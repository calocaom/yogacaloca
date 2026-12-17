#!/usr/bin/env swift
import AVFoundation
import Foundation
import ImageIO
import UniformTypeIdentifiers

let root = URL(fileURLWithPath: FileManager.default.currentDirectoryPath)
let videosDir = root.appendingPathComponent("public/videos")
let imagesDir = root.appendingPathComponent("public/images")
let scratch = URL(fileURLWithPath: "/tmp/yc-hq-compress")
try FileManager.default.createDirectory(at: scratch, withIntermediateDirectories: true)

func fileSize(_ url: URL) -> Int64 {
  ((try? FileManager.default.attributesOfItem(atPath: url.path)[.size] as? NSNumber)?.int64Value) ?? 0
}

func formatBytes(_ bytes: Int64) -> String {
  ByteCountFormatter.string(fromByteCount: bytes, countStyle: .file)
}

func compressVideo(at source: URL) async throws {
  let asset = AVURLAsset(url: source)
  let name = source.deletingPathExtension().lastPathComponent
  let temp = scratch.appendingPathComponent("\(name)-tmp.mp4")
  try? FileManager.default.removeItem(at: temp)

  let available = AVAssetExportSession.exportPresets(compatibleWith: asset)
  let presets = [AVAssetExportPreset1920x1080, AVAssetExportPreset1280x720, AVAssetExportPresetHighestQuality]
  guard let preset = presets.first(where: { available.contains($0) }) else {
    print("skip \(source.lastPathComponent): no export preset")
    return
  }

  let composition = AVMutableComposition()
  let videoTracks = try await asset.loadTracks(withMediaType: .video)
  guard let sourceTrack = videoTracks.first,
        let compTrack = composition.addMutableTrack(withMediaType: .video, preferredTrackID: kCMPersistentTrackID_Invalid)
  else {
    print("skip \(source.lastPathComponent): no video track")
    return
  }
  let duration = try await asset.load(.duration)
  try compTrack.insertTimeRange(CMTimeRange(start: .zero, duration: duration), of: sourceTrack, at: .zero)
  if let transform = try? await sourceTrack.load(.preferredTransform) {
    compTrack.preferredTransform = transform
  }

  guard let export = AVAssetExportSession(asset: composition, presetName: preset) else {
    print("skip \(source.lastPathComponent): export session failed")
    return
  }
  export.outputURL = temp
  export.outputFileType = AVFileType.mp4
  export.shouldOptimizeForNetworkUse = true
  export.metadataItemFilter = AVMetadataItemFilter.forSharing()

  await withCheckedContinuation { (cont: CheckedContinuation<Void, Never>) in
    export.exportAsynchronously { cont.resume() }
  }
  if let error = export.error {
    throw error
  }

  let before = fileSize(source)
  let after = fileSize(temp)
  if after > 0, after < before {
    _ = try FileManager.default.replaceItemAt(source, withItemAt: temp)
    print("video \(source.lastPathComponent): \(formatBytes(before)) → \(formatBytes(after)) (\(preset))")
  } else {
    try? FileManager.default.removeItem(at: temp)
    print("video \(source.lastPathComponent): kept \(formatBytes(before)) (re-encode was \(formatBytes(after)))")
  }
}

func compressImage(at source: URL) throws {
  let ext = source.pathExtension.lowercased()
  guard ext == "jpg" || ext == "jpeg" else {
    print("image \(source.lastPathComponent): skipped (\(ext))")
    return
  }
  guard let src = CGImageSourceCreateWithURL(source as CFURL, nil),
        let image = CGImageSourceCreateImageAtIndex(src, 0, nil)
  else {
    print("image \(source.lastPathComponent): could not read")
    return
  }

  let temp = scratch.appendingPathComponent(source.lastPathComponent)
  try? FileManager.default.removeItem(at: temp)
  guard let dest = CGImageDestinationCreateWithURL(temp as CFURL, UTType.jpeg.identifier as CFString, 1, nil) else { return }
  CGImageDestinationAddImage(dest, image, [kCGImageDestinationLossyCompressionQuality: 0.92] as CFDictionary)
  guard CGImageDestinationFinalize(dest) else {
    print("image \(source.lastPathComponent): write failed")
    return
  }

  let before = fileSize(source)
  let after = fileSize(temp)
  if after > 0, after < before {
    _ = try FileManager.default.replaceItemAt(source, withItemAt: temp)
    print("image \(source.lastPathComponent): \(formatBytes(before)) → \(formatBytes(after))")
  } else {
    try? FileManager.default.removeItem(at: temp)
    print("image \(source.lastPathComponent): kept \(formatBytes(before))")
  }
}

let videos = try FileManager.default.contentsOfDirectory(at: videosDir, includingPropertiesForKeys: nil)
  .filter { $0.pathExtension.lowercased() == "mp4" }
  .sorted { $0.lastPathComponent < $1.lastPathComponent }

for video in videos {
  try await compressVideo(at: video)
}

let images = try FileManager.default.contentsOfDirectory(at: imagesDir, includingPropertiesForKeys: nil)
  .filter { ["jpg", "jpeg", "png"].contains($0.pathExtension.lowercased()) }
  .sorted { $0.lastPathComponent < $1.lastPathComponent }

for image in images {
  try compressImage(at: image)
}

print("---")
print("videos:", formatBytes(videos.reduce(Int64(0)) { $0 + fileSize($1) }))
print("images:", formatBytes(images.reduce(Int64(0)) { $0 + fileSize($1) }))
