import { BufferGeometry, Float32BufferAttribute, LineBasicMaterial, LineSegments, type Group } from 'three'
import { dieCut, shade, type Point } from './paper'
import { smooth } from './motion'

// Two separately printed pieces per illustration. Trace clockwise on a 1254px
// square. The background overlaps the raised foreground at a natural seam.
type Illustration = {
  width: number
  center: Point
  rear: Point[]
  front: Point[]
  pierced?: boolean
}

const illustrations: Record<string, Illustration> = {
  brain: {
    width: 4.54,
    center: [626, 1236],
    rear: [
      [600,991], [603,847], [587,806], [531,747], [481,752], [431,731],
      [383,736], [339,718], [298,681], [278,632], [202,633], [152,621],
      [120,601], [81,589], [55,557], [35,450], [45,408], [62,373],
      [64,328], [84,302], [111,276], [150,206], [197,172], [257,113],
      [333,79], [360,52], [430,38], [495,24], [546,17], [605,10],
      [663,13], [681,24], [711,14], [775,23], [835,54], [899,72],
      [965,112], [989,149], [1045,194], [1069,241], [1113,283],
      [1146,343], [1177,398], [1174,446], [1197,509], [1187,564],
      [1190,602], [1157,667], [1127,689], [1091,693], [1068,746],
      [1017,793], [926,828], [827,845], [763,818], [722,865], [692,941],
      [683,1009],
    ],
    front: [
      [14,1033], [54,995], [70,931], [102,913], [97,887], [149,853],
      [126,850], [167,814], [210,806], [220,793], [325,821], [406,827],
      [512,853], [581,897], [627,958], [725,893], [836,854], [953,833],
      [1042,811], [1136,876], [1124,887], [1177,918], [1162,926],
      [1185,958], [1191,989], [1239,1026], [1235,1041], [1150,1155],
      [865,1197], [694,1239], [610,1246], [523,1235], [314,1192], [91,1162],
    ],
  },
  pho: {
    width: 4.95,
    center: [581, 1237],
    rear: [
      [67,785], [36,692], [44,623], [71,569], [115,524], [177,483],
      [155,465], [190,453], [243,448], [306,425], [322,403], [378,359],
      [398,401], [478,390], [458,336], [472,302], [464,281], [500,225],
      [533,196], [580,194], [614,180], [678,163], [721,160], [747,178],
      [1216,7], [1230,21], [1229,44], [776,200], [778,205], [1237,53],
      [1250,68], [1250,91], [783,231], [788,284], [744,352], [754,388],
      [834,404], [929,434], [1004,470], [1066,520], [1108,584], [1128,652],
      [1123,715], [1086,817], [987,923], [792,1011], [627,1040], [378,1016],
      [184,943],
    ],
    front: [
      [38,681], [51,722], [89,780], [155,837], [245,887], [362,924],
      [463,941], [582,949], [712,942], [843,911], [944,868], [1028,821],
      [1094,754], [1126,676], [1121,719], [1094,802], [1038,921],
      [974,1006], [899,1074], [792,1139], [775,1171], [740,1204],
      [683,1230], [610,1244], [498,1236], [435,1219], [381,1187], [351,1140],
      [283,1101], [214,1047], [135,955], [89,868], [52,762],
    ],
  },
  bridge: {
    width: 4.6,
    center: [603, 1218],
    pierced: true,
    rear: [
      [10,756], [47,713], [34,679], [68,568], [84,542], [121,522], [126,499],
      [154,483], [187,366], [195,279], [205,269], [220,289], [248,289],
      [259,268], [272,291], [272,315], [298,386], [334,447], [379,482],
      [415,463], [487,398], [544,323], [608,205], [651,98], [660,41],
      [684,16], [704,40], [721,64], [802,68], [831,19], [859,52],
      [868,115], [922,254], [1000,429], [1081,579], [1152,680],
      [1172,695], [1175,750], [1198,768], [1229,840], [1245,858], [1235,921],
      [581,1169], [483,1154], [104,887], [10,820],
    ],
    front: [
      [10,750], [18,767], [488,1078], [536,1097], [573,1095], [1196,878],
      [1242,852], [1246,956], [1196,982], [1195,1020], [1153,1042],
      [621,1236], [606,1196], [542,1205], [475,1180], [461,1217],
      [45,903], [43,859], [13,839],
    ],
  },
}

// Fine verticals can disappear as the artwork is scaled down. A single batch
// of 3D hangers connects the suspension cable to the deck even at phone size.
function suspension(parent: Group, { center, width }: Illustration) {
  const ends: number[] = []
  const s = width / 1254
  const span = (cable: Point[], step: number, deck: (x: number) => number) => {
    let segment = 1
    for (let x = cable[0][0]; x < cable.at(-1)![0]; x += step) {
      while (cable[segment][0] < x) segment++
      const [x0, y0] = cable[segment - 1]
      const [x1, y1] = cable[segment]
      const top = y0 + (y1 - y0) * (x - x0) / (x1 - x0)
      for (const y of [top, deck(x)]) ends.push((x - center[0]) * s, (center[1] - y) * s, 0.013)
    }
  }
  span([[306,400],[337,458],[379,482],[415,463],[487,398],[544,323],[608,205],[647,110]],
    19, x => 447 + x * 0.28)
  span([[877,140],[922,254],[1000,429],[1081,579],[1125,644]],
    24, x => 405 + x * 0.278)
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(ends, 3))
  parent.add(new LineSegments(geometry, new LineBasicMaterial({ color: '#d4632b' })))
}

export const hasCutout = (photo: string) => Object.hasOwn(illustrations, photo)

export function createCutout(parent: Group, photo: string) {
  const { center, width, rear, front, pierced } = illustrations[photo]
  const point = ([x, y]: Point): Point => [(x * 360) / 1254, (y * 360) / 1254]
  const piece = (outline: Point[], rim: number) =>
    dieCut(parent, photo, outline.map(point), point(center), width / 360, 1, rim, [], pierced)
  piece(rear, 0.012)
  if (photo === 'bridge') suspension(parent, illustrations.bridge)
  const relief = piece(front, 0.008)
  const contact = shade(parent, 0, 0.013, 0.04, width * 0.92, 0.95)
  contact.rotation.x = -Math.PI / 2
  return (rise: number) => {
    const out = smooth(0.49, 0.86, rise)
    // The lower leaf springs forward as the main hinge opens. Its extra
    // depth is visible from the side, even with motion disabled.
    relief.position.z = 0.064 + 0.154 * out
    relief.rotation.x = -0.067 * out
  }
}
