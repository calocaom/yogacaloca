/** Natural Earth projection onto the world map's box, cropped just below South America so Antarctica is left out. */

const RADIANS = Math.PI / 180
const NORTH = 84
const SOUTH = -57

/**
 * Natural Earth I, in projection units with north up.
 * @param {number} longitude
 * @param {number} latitude
 * @returns {[number, number]}
 */
function naturalEarth(longitude, latitude) {
  const lambda = longitude * RADIANS
  const phi = latitude * RADIANS
  const phi2 = phi * phi
  const phi4 = phi2 * phi2
  return [
    lambda * (0.8707 - 0.131979 * phi2 + phi4 * (-0.013791 + phi4 * (0.003971 * phi2 - 0.001529 * phi4))),
    phi * (1.007226 + phi2 * (0.015085 + phi4 * (-0.044475 + 0.028874 * phi2 - 0.005916 * phi4))),
  ]
}

const [EDGE] = naturalEarth(180, 0)
const [, TOP] = naturalEarth(0, NORTH)
const [, BOTTOM] = naturalEarth(0, SOUTH)

export const MAP_WIDTH = 1000
const SCALE = MAP_WIDTH / (2 * EDGE)
export const MAP_HEIGHT = Math.round((TOP - BOTTOM) * SCALE)

/**
 * Places a point on the map, in the same units as its viewBox.
 * @param {[number, number]} coordinates [longitude, latitude]
 * @returns {[number, number]}
 */
export function project([longitude, latitude]) {
  const [x, y] = naturalEarth(longitude, latitude)
  return [(x + EDGE) * SCALE, (TOP - y) * SCALE]
}
