/* 3D Latvijas karte (Three.js).
   Zeme ir reljefa tīkls ar krāsām pēc augstuma (laukiem, mežiem, augstienēm, ezeriem) un upēm.
   Sākumā zeme saplūst no tūkstošiem daļiņu. Notikumi ir karmīnsarkani stari, uz kuriem var uzklikšķināt. */
const Scene = (() => {
  const COL = {
    fog: 0xE3ECDF, carmine: 0xD42340, ash: 0x8A918B, white: 0xFFFFFF,
    side: 0x4A3F33, cap: 0x5E7E3C, river: 0x2E8BC4
  };
  const LAND = {   // krāsas pēc zemes veida
    field: '#6E8C45', meadow: '#557A36', forest: '#2C5230', forest2: '#3A6436',
    hill: '#6F8C4C', high: '#A3A36C', bog: '#857F57', lake: '#5A8FAE'
  };
  const LON0 = 24.6, LAT0 = 56.88, K = 2.2, COS = Math.cos(LAT0 * Math.PI / 180);
  const BASE = 0.12;     // plātnes biezums
  const H = 0.42;        // reljefa pārspīlējums
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Augstienes (aptuveni): [garums, platums, izplešanās, augstums]
  const UPLANDS = [
    [25.96, 56.87, 0.55, 1.00],  // Vidzemes augstiene (Gaiziņkalns)
    [27.30, 56.35, 0.55, 0.78],  // Latgales augstiene
    [21.95, 56.80, 0.42, 0.55],  // Rietumkursas augstiene
    [26.25, 55.95, 0.35, 0.52],  // Augšzeme
    [22.55, 57.30, 0.32, 0.40],  // Ziemeļkursas augstiene
    [25.20, 57.55, 0.30, 0.30],  // Idumejas augstiene
    [27.10, 57.30, 0.30, 0.45]   // Alūksnes augstiene
  ];
  // Ezeri: krasta līnija [garums, platums]. Lubāns, Rāzna, Burtnieks, Usma, Engure un Babītes ezers – pēc Natural Earth 1:10m datiem
  const LAKES = [
    ['Lubāns', [[26.959, 56.801], [26.963, 56.799], [26.993, 56.791], [26.83, 56.72], [26.794, 56.711], [26.774, 56.716], [26.782, 56.747], [26.807, 56.778], [26.838, 56.802], [26.866, 56.812], [26.884, 56.815], [26.914, 56.826], [26.932, 56.826], [26.941, 56.823], [26.95, 56.819], [26.956, 56.812]]],
    ['Rāzna', [[27.512, 56.336], [27.514, 56.322], [27.514, 56.308], [27.503, 56.293], [27.478, 56.291], [27.431, 56.298], [27.418, 56.317], [27.399, 56.324], [27.377, 56.326], [27.356, 56.332], [27.356, 56.339], [27.401, 56.345], [27.422, 56.351], [27.421, 56.363], [27.416, 56.372], [27.421, 56.378], [27.43, 56.377], [27.452, 56.362], [27.463, 56.361], [27.474, 56.361], [27.486, 56.36], [27.503, 56.349]]],
    ['Burtnieks', [[25.294, 57.736], [25.303, 57.718], [25.321, 57.703], [25.316, 57.698], [25.311, 57.698], [25.3, 57.703], [25.279, 57.704], [25.251, 57.709], [25.228, 57.717], [25.218, 57.726], [25.21, 57.745], [25.193, 57.766], [25.173, 57.784], [25.156, 57.792], [25.179, 57.796], [25.229, 57.775], [25.259, 57.771], [25.26, 57.766], [25.258, 57.765], [25.255, 57.765], [25.252, 57.764], [25.281, 57.753]]],
    ['Usma', [[22.176, 57.128], [22.171, 57.138], [22.158, 57.151], [22.151, 57.164], [22.148, 57.176], [22.126, 57.176], [22.111, 57.183], [22.112, 57.206], [22.134, 57.218], [22.157, 57.219], [22.167, 57.235], [22.181, 57.242], [22.201, 57.235], [22.211, 57.23], [22.205, 57.223], [22.198, 57.212], [22.206, 57.201], [22.209, 57.186], [22.204, 57.174], [22.197, 57.155], [22.187, 57.132], [22.176, 57.128]]],
    ['Engure', [[23.083, 57.288], [23.098, 57.296], [23.097, 57.309], [23.089, 57.319], [23.113, 57.316], [23.133, 57.293], [23.137, 57.269], [23.146, 57.25], [23.142, 57.234], [23.152, 57.222], [23.163, 57.215], [23.146, 57.212], [23.125, 57.215], [23.125, 57.23], [23.124, 57.252], [23.098, 57.261], [23.074, 57.263], [23.074, 57.27], [23.077, 57.282], [23.083, 57.288]]],
    ['Liepājas ezers', [[21.025, 56.375], [21.022, 56.43], [21.035, 56.48], [21.055, 56.505], [21.075, 56.49], [21.072, 56.44], [21.06, 56.39], [21.04, 56.37]]],
    ['Papes ezers', [[21.06, 56.125], [21.055, 56.165], [21.065, 56.2], [21.09, 56.205], [21.10, 56.17], [21.085, 56.13]]],
    ['Babītes ezers', [[23.653, 56.894], [23.646, 56.905], [23.667, 56.913], [23.686, 56.919], [23.709, 56.925], [23.748, 56.931], [23.773, 56.936], [23.794, 56.941], [23.823, 56.948], [23.837, 56.945], [23.807, 56.927], [23.759, 56.913], [23.741, 56.91], [23.723, 56.902], [23.698, 56.899], [23.678, 56.895], [23.653, 56.894]]],
    ['Kaņieris', [[23.42, 56.985], [23.445, 57.01], [23.49, 57.015], [23.515, 56.995], [23.48, 56.975], [23.44, 56.975]]],
    ['Ķīšezers', [[24.155, 56.99], [24.165, 57.025], [24.195, 57.045], [24.23, 57.035], [24.24, 57.005], [24.215, 56.985], [24.18, 56.98]]],
    ['Juglas ezers', [[24.24, 56.975], [24.255, 56.995], [24.29, 56.995], [24.30, 56.978], [24.275, 56.965]]],
    ['Alūksnes ezers', [[27.005, 57.41], [27.02, 57.437], [27.06, 57.447], [27.095, 57.437], [27.10, 57.418], [27.07, 57.402], [27.03, 57.4]]],
    ['Rušons', [[26.79, 56.205], [26.81, 56.235], [26.86, 56.25], [26.91, 56.24], [26.925, 56.215], [26.89, 56.195], [26.83, 56.192]]],
    ['Lielais Ludzas ezers', [[27.66, 56.55], [27.685, 56.57], [27.725, 56.572], [27.75, 56.558], [27.73, 56.542], [27.69, 56.54]]],
    ['Ežezers', [[27.70, 56.15], [27.71, 56.18], [27.745, 56.195], [27.775, 56.185], [27.77, 56.155], [27.735, 56.142]]],
    ['Durbes ezers', [[21.33, 56.575], [21.35, 56.6], [21.385, 56.6], [21.40, 56.585], [21.375, 56.565], [21.345, 56.565]]],
    ['Dridzis', [[27.50, 55.98], [27.51, 56.0], [27.545, 56.005], [27.56, 55.99], [27.54, 55.973], [27.51, 55.972]]],
    ['Baltezers', [[24.30, 57.03], [24.31, 57.055], [24.335, 57.065], [24.35, 57.05], [24.335, 57.03], [24.315, 57.025]]]
  ];
  // Upes: [nosaukums, platums, punkti]. Daugava, Gauja, Venta, Lielupe, Mūsa, Mēmele un Aiviekste – pēc Natural Earth 1:10m datiem (publisks īpašums), vienkāršotas
  const RIVERS = [
    ['Daugava', 0.011, [[28.118, 55.601], [28.105, 55.635], [28.074, 55.661], [27.935, 55.712], [27.911, 55.756], [27.907, 55.824], [27.836, 55.825], [27.774, 55.807], [27.564, 55.793], [27.438, 55.799], [27.374, 55.815], [27.293, 55.863], [27.2, 55.86], [27.143, 55.893], [27.105, 55.88], [27.044, 55.9], [27.027, 55.887], [26.941, 55.88], [26.922, 55.887], [26.92, 55.917], [26.903, 55.921], [26.869, 55.893], [26.79, 55.915], [26.759, 55.887], [26.736, 55.888], [26.705, 55.928], [26.643, 55.907], [26.602, 55.874], [26.527, 55.866], [26.438, 55.915], [26.377, 55.998], [26.328, 56.163], [26.264, 56.211], [26.193, 56.226], [26.198, 56.284], [26.157, 56.38], [26.085, 56.414], [26.055, 56.451], [25.877, 56.495], [25.826, 56.527], [25.787, 56.53], [25.748, 56.566], [25.753, 56.62], [25.579, 56.576], [25.496, 56.582], [25.496, 56.612], [25.398, 56.631], [25.314, 56.593], [25.235, 56.586], [25.118, 56.624], [24.992, 56.62], [24.905, 56.648], [24.868, 56.695], [24.756, 56.723], [24.618, 56.785], [24.588, 56.812], [24.526, 56.814], [24.458, 56.837], [24.386, 56.842], [24.259, 56.873], [24.105, 56.957], [24.089, 57.032], [24.05, 57.071]]],
    ['Gauja', 0.008, [[25.672, 57.077], [25.662, 57.15], [25.699, 57.173], [25.775, 57.181], [25.839, 57.174], [25.875, 57.191], [25.94, 57.177], [25.988, 57.18], [26.062, 57.206], [26.088, 57.234], [26.136, 57.234], [26.162, 57.252], [26.274, 57.258], [26.458, 57.248], [26.542, 57.267], [26.561, 57.281], [26.569, 57.312], [26.469, 57.397], [26.351, 57.444], [26.393, 57.529], [26.379, 57.57], [26.262, 57.621], [26.168, 57.704], [26.119, 57.709], [26.081, 57.71], [26.025, 57.691], [25.929, 57.628], [25.679, 57.63], [25.531, 57.589], [25.386, 57.519], [25.405, 57.435], [25.387, 57.386], [25.35, 57.374], [25.259, 57.372], [25.192, 57.289], [24.94, 57.252], [24.886, 57.199], [24.818, 57.163], [24.662, 57.139], [24.572, 57.138], [24.465, 57.099], [24.378, 57.089], [24.334, 57.099], [24.325, 57.128], [24.279, 57.161]]],
    ['Venta', 0.008, [[22.505, 55.782], [22.541, 55.779], [22.626, 55.814], [22.742, 55.806], [22.837, 55.829], [22.927, 55.891], [22.949, 55.997], [22.901, 56.024], [22.818, 56.15], [22.708, 56.182], [22.598, 56.233], [22.506, 56.245], [22.281, 56.317], [22.226, 56.364], [22.221, 56.418], [22.016, 56.553], [21.988, 56.587], [21.995, 56.63], [22.032, 56.647], [22.033, 56.668], [21.995, 56.778], [22.071, 56.895], [21.888, 57.097], [21.867, 57.11], [21.814, 57.102], [21.747, 57.174], [21.674, 57.201], [21.641, 57.232], [21.572, 57.318], [21.599, 57.39], [21.554, 57.413]]],
    ['Lielupe', 0.008, [[24.209, 56.407], [24.082, 56.431], [24.058, 56.449], [24.042, 56.51], [23.998, 56.536], [23.96, 56.597], [23.934, 56.616], [23.757, 56.658], [23.728, 56.674], [23.661, 56.734], [23.633, 56.795], [23.577, 56.838], [23.621, 56.893], [23.631, 56.932], [23.736, 56.942], [23.787, 56.964], [23.827, 56.962], [23.917, 56.984], [23.938, 57.009]]],
    ['Aiviekste', 0.005, [[26.919, 56.821], [26.985, 56.878], [26.954, 56.921], [26.912, 56.939], [26.851, 56.94], [26.715, 56.908], [26.584, 56.814], [26.511, 56.784], [26.449, 56.778], [26.024, 56.684], [25.943, 56.655], [25.932, 56.638], [25.76, 56.606]]],
    ['Ogre', 0.004, [[25.75, 56.95], [25.45, 56.95], [25.15, 56.92], [24.90, 56.88], [24.62, 56.82]]],
    ['Salaca', 0.005, [[25.20, 57.76], [24.95, 57.80], [24.70, 57.82], [24.52, 57.79], [24.37, 57.755]]],
    ['Abava', 0.004, [[23.10, 56.92], [22.90, 56.99], [22.78, 57.035], [22.57, 57.05], [22.30, 57.06], [22.05, 57.10]]],
    ['Mēmele', 0.004, [[25.855, 56.038], [25.826, 56.074], [25.818, 56.136], [25.693, 56.204], [25.593, 56.226], [25.476, 56.232], [25.422, 56.233], [25.303, 56.211], [25.245, 56.251], [25.128, 56.291], [25.044, 56.366], [24.93, 56.411], [24.892, 56.439], [24.857, 56.436], [24.845, 56.405], [24.805, 56.409], [24.678, 56.378], [24.611, 56.339], [24.596, 56.344], [24.542, 56.328], [24.428, 56.353], [24.316, 56.421], [24.226, 56.427], [24.163, 56.412]]],
    ['Mūsa', 0.004, [[25.283, 55.958], [25.18, 55.994], [25.103, 55.994], [25.074, 55.981], [24.958, 55.856], [24.9, 55.834], [24.875, 55.81], [24.816, 55.795], [24.613, 55.796], [24.54, 55.805], [24.372, 55.793], [24.291, 55.807], [24.268, 55.852], [24.311, 56.02], [24.424, 56.086], [24.449, 56.151], [24.397, 56.273], [24.292, 56.314], [24.26, 56.348], [24.25, 56.386], [24.209, 56.407]]],
    ['Bārta', 0.004, [[21.75, 56.27], [21.45, 56.35], [21.25, 56.40], [21.08, 56.43]]],
    ['Dubna', 0.004, [[26.85, 56.45], [26.55, 56.40], [26.17, 56.355]]],
    ['Rēzekne', 0.003, [[27.33, 56.51], [27.05, 56.60], [26.80, 56.72]]],
    ['Iecava', 0.003, [[24.55, 56.62], [24.20, 56.60], [23.90, 56.60]]],
    ['Pededze', 0.003, [[27.30, 57.50], [27.15, 57.20], [26.95, 56.95], [26.85, 56.78]]]
  ];
  // Galvenie autoceļi (A) un daži reģionālie: [nosaukums, gads, galvenais?, punkti]
  const ROADS = [
    ['A1', 1925, 1, [[24.12, 56.97], [24.22, 57.01], [24.33, 57.07], [24.40, 57.17], [24.43, 57.27], [24.44, 57.40], [24.42, 57.55], [24.39, 57.68], [24.38, 57.76], [24.39, 57.88]]],
    ['A2', 1925, 1, [[24.18, 56.98], [24.40, 57.03], [24.62, 57.08], [24.85, 57.14], [25.05, 57.22], [25.25, 57.28], [25.50, 57.36], [25.75, 57.40], [25.90, 57.42], [26.15, 57.48], [26.45, 57.55], [26.80, 57.58], [27.10, 57.63]]],
    ['A3', 1925, 1, [[24.70, 57.10], [24.82, 57.22], [25.02, 57.36], [25.25, 57.47], [25.42, 57.54], [25.62, 57.61], [25.85, 57.70], [26.03, 57.78]]],
    ['A4', 1975, 1, [[24.30, 57.06], [24.38, 57.00], [24.42, 56.93], [24.40, 56.87]]],
    ['A5', 1985, 1, [[24.40, 56.87], [24.25, 56.84], [24.08, 56.86], [23.95, 56.90], [23.88, 56.95]]],
    ['A6', 1925, 1, [[24.13, 56.94], [24.35, 56.865], [24.60, 56.825], [24.80, 56.735], [25.10, 56.665], [25.43, 56.66], [25.72, 56.635], [25.90, 56.52], [26.17, 56.37], [26.32, 56.15], [26.50, 55.90], [26.80, 55.925], [27.17, 55.905], [27.60, 55.83]]],
    ['A7', 1925, 1, [[24.12, 56.93], [24.20, 56.85], [24.23, 56.72], [24.20, 56.60], [24.19, 56.41], [24.12, 56.20]]],
    ['A8', 1925, 1, [[24.08, 56.92], [23.95, 56.80], [23.80, 56.70], [23.72, 56.65], [23.73, 56.52], [23.75, 56.30]]],
    ['A9', 1925, 1, [[24.05, 56.92], [23.85, 56.85], [23.55, 56.80], [23.20, 56.75], [22.85, 56.70], [22.57, 56.68], [22.49, 56.66], [22.02, 56.68], [21.62, 56.71], [21.30, 56.60], [21.06, 56.52]]],
    ['A10', 1925, 1, [[24.02, 56.94], [23.85, 56.96], [23.55, 56.96], [23.15, 56.97], [22.80, 57.05], [22.40, 57.15], [22.00, 57.28], [21.62, 57.38]]],
    ['A11', 1925, 1, [[21.05, 56.50], [21.10, 56.30], [21.16, 56.16], [21.18, 56.0]]],
    ['A12', 1925, 1, [[25.88, 56.51], [26.20, 56.52], [26.60, 56.50], [27.00, 56.50], [27.33, 56.51], [27.71, 56.55], [28.15, 56.48]]],
    ['A13', 1925, 1, [[27.95, 57.05], [27.68, 56.78], [27.45, 56.62], [27.33, 56.51], [27.05, 56.30], [26.75, 56.05], [26.53, 55.88], [26.30, 55.72]]],
    ['P', 1935, 0, [[21.98, 56.97], [22.25, 56.80], [22.49, 56.66]]],
    ['P', 1935, 0, [[23.15, 56.97], [22.85, 57.10], [22.59, 57.245], [22.35, 57.50]]],
    ['P', 1935, 0, [[25.88, 56.51], [26.05, 56.70], [26.22, 56.85], [26.50, 57.03], [26.75, 57.18], [27.05, 57.42]]],
    ['P', 1935, 0, [[24.60, 56.82], [25.00, 56.86], [25.40, 56.88], [25.80, 56.86], [26.22, 56.85]]],
    ['P', 1935, 0, [[25.42, 57.54], [25.42, 57.75], [25.40, 57.88]]],
    ['P', 1935, 0, [[23.72, 56.65], [23.28, 56.62], [22.80, 56.62], [22.49, 56.66]]],
    ['P', 1935, 0, [[21.98, 56.97], [21.60, 56.72]]],
    ['P', 1935, 0, [[27.33, 56.51], [27.40, 56.80], [27.30, 57.10], [27.05, 57.42]]]
  ];
  // Jūra (aptuveni) – fona plaknei. Latvijas krastu precīzi nosedz pati karte.
  const SEA = [[14, 53], [19.8, 54.4], [20.0, 54.9], [21.1, 55.3], [21.07, 55.75], [21.0, 56.1], [20.98, 56.5], [21.17, 56.9], [21.55, 57.42], [22.0, 57.6], [22.6, 57.76],
    [23.1, 57.35], [23.4, 57.08], [23.8, 56.98], [24.1, 57.03], [24.35, 57.25], [24.37, 57.87], [24.25, 58.3], [23.7, 58.32], [23.5, 58.6], [23.4, 59.6], [14, 59.6]];
  const SAAREMAA = [[21.85, 57.93], [22.2, 58.2], [21.95, 58.5], [22.6, 58.62], [23.3, 58.5], [23.05, 58.25], [22.3, 58.0]];
  const PLACES = [
    { lv: 'Rīga', en: 'Riga', lon: 24.105, lat: 56.95, kind: 'city' },
    { lv: 'Daugavpils', en: 'Daugavpils', lon: 26.53, lat: 55.875, kind: 'city' },
    { lv: 'Liepāja', en: 'Liepāja', lon: 21.01, lat: 56.51, kind: 'city' },
    { lv: 'Ventspils', en: 'Ventspils', lon: 21.57, lat: 57.39, kind: 'city' },
    { lv: 'Jelgava', en: 'Jelgava', lon: 23.72, lat: 56.65, kind: 'city' },
    { lv: 'Cēsis', en: 'Cēsis', lon: 25.27, lat: 57.31, kind: 'city' },
    { lv: 'Valmiera', en: 'Valmiera', lon: 25.42, lat: 57.54, kind: 'city' },
    { lv: 'Rēzekne', en: 'Rēzekne', lon: 27.33, lat: 56.51, kind: 'city' },
    // mazākas pilsētas – nosaukumi redzami tikai tuvumā
    { lv: 'Jēkabpils', en: 'Jēkabpils', lon: 25.86, lat: 56.5, kind: 'town' },
    { lv: 'Ogre', en: 'Ogre', lon: 24.6, lat: 56.82, kind: 'town' },
    { lv: 'Tukums', en: 'Tukums', lon: 23.155, lat: 56.967, kind: 'town' },
    { lv: 'Kuldīga', en: 'Kuldīga', lon: 21.97, lat: 56.97, kind: 'town' },
    { lv: 'Talsi', en: 'Talsi', lon: 22.59, lat: 57.245, kind: 'town' },
    { lv: 'Sigulda', en: 'Sigulda', lon: 24.86, lat: 57.155, kind: 'town' },
    { lv: 'Bauska', en: 'Bauska', lon: 24.19, lat: 56.41, kind: 'town' },
    { lv: 'Madona', en: 'Madona', lon: 26.22, lat: 56.85, kind: 'town' },
    { lv: 'Alūksne', en: 'Alūksne', lon: 27.05, lat: 57.42, kind: 'town' },
    { lv: 'Gulbene', en: 'Gulbene', lon: 26.75, lat: 57.18, kind: 'town' },
    { lv: 'Krāslava', en: 'Krāslava', lon: 27.17, lat: 55.9, kind: 'town' },
    { lv: 'Ludza', en: 'Ludza', lon: 27.72, lat: 56.55, kind: 'town' },
    { lv: 'Saldus', en: 'Saldus', lon: 22.49, lat: 56.66, kind: 'town' },
    { lv: 'Dobele', en: 'Dobele', lon: 23.28, lat: 56.62, kind: 'town' },
    { lv: 'Limbaži', en: 'Limbaži', lon: 24.71, lat: 57.51, kind: 'town' },
    { lv: 'Aizkraukle', en: 'Aizkraukle', lon: 25.25, lat: 56.6, kind: 'town' },
    { lv: 'Valka', en: 'Valka', lon: 26.03, lat: 57.775, kind: 'town' },
    { lv: 'Smiltene', en: 'Smiltene', lon: 25.9, lat: 57.425, kind: 'town' },
    { lv: 'Balvi', en: 'Balvi', lon: 27.26, lat: 57.13, kind: 'town' },
    { lv: 'Preiļi', en: 'Preiļi', lon: 26.72, lat: 56.29, kind: 'town' },
    { lv: 'Līvāni', en: 'Līvāni', lon: 26.18, lat: 56.355, kind: 'town' },
    { lv: 'Aizpute', en: 'Aizpute', lon: 21.6, lat: 56.72, kind: 'town' },
    { lv: 'Salacgrīva', en: 'Salacgrīva', lon: 24.36, lat: 57.75, kind: 'town' },
    { lv: 'Kandava', en: 'Kandava', lon: 22.78, lat: 57.035, kind: 'town' },
    { lv: 'Rūjiena', en: 'Rūjiena', lon: 25.33, lat: 57.9, kind: 'town' },
    { lv: 'Jūrmala', en: 'Jūrmala', lon: 23.77, lat: 56.97, kind: 'town' },
    { lv: 'Rīgas jūras līcis', en: 'Gulf of Riga', lon: 23.55, lat: 57.55, kind: 'water' },
    { lv: 'Baltijas jūra', en: 'Baltic Sea', lon: 20.35, lat: 56.95, kind: 'water' },
    { lv: 'Igaunija', en: 'Estonia', lon: 25.6, lat: 58.35, kind: 'land' },
    { lv: 'Lietuva', en: 'Lithuania', lon: 23.6, lat: 55.35, kind: 'land' },
    { lv: 'Krievija', en: 'Russia', lon: 28.75, lat: 57.05, kind: 'land' },
    { lv: 'Baltkrievija', en: 'Belarus', lon: 27.9, lat: 55.45, kind: 'land' }
  ];

  /* ---------- Reālā zemes sega (aptuveni pēc mežu un zemes lietojuma kartēm) ---------- */
  // [garums, platums, izplešanās garumā, platumā, + vairāk meža / − vairāk lauku]
  const COVER = [
    [22.15, 57.32, 0.75, 0.22, 0.30],   // Ziemeļkurzemes meži (Slītere, Ugāle, Usma)
    [21.55, 56.78, 0.30, 0.22, 0.10],   // Rietumkurzeme
    [23.45, 56.97, 0.30, 0.08, 0.28],   // Ķemeri un Tukuma meži
    [24.45, 57.12, 0.30, 0.12, 0.26],   // Ādažu, Garkalnes, Carnikavas sili
    [24.95, 57.30, 0.35, 0.15, 0.18],   // Gaujas ieleja
    [24.80, 57.70, 0.35, 0.15, 0.10],   // Ziemeļvidzeme
    [26.80, 57.40, 0.45, 0.20, 0.25],   // Ape, Alūksne, Gulbene
    [26.60, 56.70, 0.40, 0.18, 0.18],   // Lubāna līdzenums
    [27.25, 55.92, 0.40, 0.12, 0.18],   // Krāslavas un Daugavpils sili
    [25.30, 56.25, 0.35, 0.15, 0.08],   // Sēlija
    [23.95, 56.55, 0.95, 0.24, -0.42],  // Zemgales līdzenums – galvenā aramzeme
    [22.55, 56.62, 0.35, 0.15, -0.16],  // Saldus apkārtne
    [25.45, 57.70, 0.30, 0.15, -0.12],  // Valmieras–Rūjienas lauki
    [27.30, 56.42, 0.35, 0.18, -0.10],  // Latgales augstiene
    [25.90, 56.85, 0.30, 0.15, -0.06]   // Vidzemes augstiene
  ];
  // lielie purvi: Teiči, Cena, Ķemeri, Seda, Stikli, Lubāns, Lauga, Ziemeļkurzeme
  const BOGS = [[26.45, 56.62, 0.11, 0.06], [23.82, 56.86, 0.06, 0.035], [23.47, 56.95, 0.07, 0.03], [25.78, 57.64, 0.07, 0.035],
    [21.95, 57.36, 0.08, 0.035], [26.95, 56.68, 0.10, 0.05], [24.72, 57.62, 0.05, 0.03], [22.60, 57.55, 0.06, 0.03]];
  // pilsētas: [garums, platums, max rādiuss, dibināta, augšanas veids]
  const CITIES = [
    [24.11, 56.95, 0.19, 1201, 'riga'], [26.53, 55.875, 0.085, 1275, 'med'], [21.03, 56.51, 0.075, 1253, 'med'], [23.72, 56.65, 0.065, 1265, 'med'],
    [23.62, 56.965, 0.04, 1840, 'mod'], [23.82, 56.975, 0.04, 1840, 'mod'], [21.59, 57.39, 0.055, 1290, 'med'], [27.33, 56.51, 0.05, 1285, 'med'],
    [25.42, 57.54, 0.045, 1283, 'med'], [25.86, 56.50, 0.045, 1670, 'med'], [24.60, 56.82, 0.04, 1870, 'mod'], [25.27, 57.31, 0.035, 1206, 'med'],
    [23.15, 56.97, 0.03, 1400, 'med'], [21.97, 56.97, 0.03, 1242, 'med'], [24.19, 56.41, 0.028, 1450, 'med'], [24.86, 57.155, 0.026, 1880, 'mod'],
    [22.59, 57.245, 0.026, 1300, 'med'], [24.35, 56.86, 0.03, 1950, 'sov'], [24.71, 57.51, 0.022, 1300, 'med'], [26.22, 56.85, 0.025, 1870, 'mod'],
    [26.75, 57.18, 0.02, 1900, 'mod'], [27.05, 57.42, 0.022, 1342, 'med'], [27.17, 55.90, 0.022, 1700, 'med'], [27.72, 56.55, 0.022, 1399, 'med'],
    [22.49, 56.66, 0.025, 1856, 'mod'], [23.28, 56.62, 0.025, 1495, 'med'], [25.25, 56.60, 0.025, 1960, 'sov'], [23.94, 56.79, 0.02, 1960, 'sov']
,
    // mazākas pilsētas (pievienotas vēlāk): Valka, Smiltene, Balvi, Preiļi, Līvāni, Aizpute, Salacgrīva, Kandava, Rūjiena, Grobiņa
    [26.03, 57.775, 0.02, 1584, 'med'], [25.90, 57.425, 0.018, 1427, 'med'], [27.26, 57.13, 0.018, 1900, 'mod'], [26.72, 56.29, 0.018, 1900, 'mod'],
    [26.18, 56.355, 0.018, 1900, 'mod'], [21.60, 56.72, 0.016, 1378, 'med'], [24.36, 57.75, 0.015, 1900, 'mod'], [22.78, 57.035, 0.015, 1625, 'med'],
    [25.33, 57.90, 0.015, 1900, 'mod'], [21.17, 56.54, 0.014, 1695, 'med']
  ];
  const NC = CITIES.length;
  const STREET = 0.02;   // ielu kvartāla izmērs
  const CITY_A = CITIES.map((c, i) => ((i * 0.618034 + 0.37) % 1 - 0.5) * 1.3);   // katras pilsētas ielu tīkla pagrieziens
  function cityKeys([, , , f, kind]) {
    if (kind === 'riga') return [[1200, 0], [1201, 0.07], [1600, 0.13], [1800, 0.2], [1914, 0.62], [1950, 0.6], [1990, 1], [2100, 1]];
    if (kind === 'mod') return [[f, 0], [f + 50, 0.3], [1950, 0.55], [1990, 1], [2100, 1]].sort((a, b) => a[0] - b[0]);
    if (kind === 'sov') return [[f, 0], [f + 15, 0.45], [1985, 1], [2100, 1]];
    return [[f - 1, 0], [f, 0.18], [1600, 0.25], [1850, 0.32], [1914, 0.5], [1950, 0.55], [1990, 1], [2100, 1]].filter(k => k[0] >= f - 1);
  }
  // pilskalni, mūra pilis un pilsdrupas: [garums, platums, veids, no gada, līdz gadam (sagrauta)]
  const FORTS = [
    [23.37, 56.485, 'hill', 600, 1287], [24.05, 56.44, 'hill', 600, 1290], [22.59, 57.245, 'hill', 600, 1263], [24.40, 56.822, 'hill', 900, 1220],
    [26.20, 56.205, 'hill', 1000, 1209], [25.283, 57.252, 'hill', 880, 1000], [21.168, 56.536, 'hill', 650, 850],
    [25.27, 57.312, 'castle', 1209, 1703], [24.85, 57.183, 'castle', 1214, 1776], [24.855, 57.155, 'castle', 1207, 1703], [25.425, 56.645, 'castle', 1209, 1701],
    [24.18, 56.401, 'castle', 1443, 1706], [21.97, 56.968, 'castle', 1245, 1702], [27.05, 57.42, 'castle', 1342, 1702], [27.719, 56.546, 'castle', 1399, 1654],
    [27.33, 56.51, 'castle', 1285, 1656], [26.70, 55.93, 'castle', 1275, 1577], [25.42, 57.535, 'castle', 1283, 1702], [23.28, 56.62, 'castle', 1335, 1710],
    [21.57, 57.39, 'castle', 1290, 9999], [23.02, 56.73, 'castle', 1301, 9999], [25.833, 57.807, 'castle', 1310, 1702], [24.025, 56.414, 'palace', 1736, 9999]
  ];
  // dzelzceļi ar atklāšanas gadu
  const RAILS = [
    [1861, [[24.11, 56.95], [24.35, 56.86], [24.60, 56.82], [25.25, 56.60], [25.86, 56.50], [26.20, 56.20], [26.53, 55.875]]],
    [1862, [[27.68, 56.80], [27.33, 56.51], [27.00, 56.25], [26.75, 56.05], [26.53, 55.875], [26.46, 55.73]]],
    [1868, [[24.11, 56.95], [23.95, 56.80], [23.72, 56.65]]],
    [1877, [[24.11, 56.95], [23.85, 56.975], [23.60, 56.96], [23.15, 56.97]]],
    [1889, [[24.11, 56.95], [24.40, 57.08], [24.85, 57.15], [25.27, 57.31], [25.42, 57.54], [25.85, 57.65], [26.02, 57.77]]],
    [1901, [[23.15, 56.97], [22.55, 57.15], [22.00, 57.30], [21.59, 57.39]]],
    [1904, [[25.86, 56.50], [26.30, 56.48], [26.85, 56.50], [27.33, 56.51], [27.70, 56.45], [28.08, 56.38]]],
    [1929, [[23.72, 56.65], [23.28, 56.62], [22.49, 56.66], [21.95, 56.58], [21.50, 56.53], [21.05, 56.51]]]
  ];
  // laika atslēgas: meža īpatsvars (1923. g. ~27 %, mūsdienās ~52 %) un lauku raksts
  const COVER_KEYS = [[-9000, 0.86], [1000, 0.8], [1200, 0.74], [1500, 0.62], [1700, 0.5], [1850, 0.36], [1920, 0.27], [1945, 0.29], [1960, 0.33], [1990, 0.44], [2100, 0.52]];
  // [līdumi, šaurās sloksnes (muižu laiki), sīkas viensētu parceles, kolhozu lauki, mūsdienu lauki]
  const FIELD_KEYS = [[-9000, [1, 0, 0, 0, 0]], [1150, [1, 0, 0, 0, 0]], [1300, [0, 1, 0, 0, 0]], [1840, [0, 1, 0, 0, 0]], [1900, [0, 0, 1, 0, 0]],
    [1940, [0, 0, 1, 0, 0]], [1960, [0, 0, 0, 1, 0]], [1990, [0, 0, 0, 1, 0]], [2005, [0, 0, 0, 0, 1]], [2100, [0, 0, 0, 0, 1]]];
  function keyAt(keys, y) {
    if (y <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i++) if (y <= keys[i][0]) {
      const [y0, a] = keys[i - 1], [y1, b] = keys[i], t = (y - y0) / (y1 - y0);
      return Array.isArray(a) ? a.map((v, k) => v + (b[k] - v) * t) : a + (b - a) * t;
    }
    return keys[keys.length - 1][1];
  }

  // three r147: krāsas jāpārvērš lineārā telpā, citādi tās izskatās izbalējušas
  const lin = hex => new THREE.Color(hex).convertSRGBToLinear();
  const proj = (lon, lat) => [(lon - LON0) * COS * K, -(lat - LAT0) * K];
  const unproj = (x, z) => [x / (COS * K) + LON0, -z / K + LAT0];
  const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

  /* ---------- Troksnis reljefam un mežiem ---------- */
  function hash(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
  function noise(x, y) {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function fbm(x, y) { let s = 0, a = 0.5, f = 1; for (let i = 0; i < 4; i++) { s += a * noise(x * f, y * f); f *= 2.03; a *= 0.5; } return s / 0.9375; }

  // tie paši trokšņi kā ēnotājā (lai 3D koki aug tieši tur, kur ēnotājs zīmē mežu)
  const fr = v => v - Math.floor(v);
  function h12(x, y) {
    let a = fr(x * 0.1031), b = fr(y * 0.1031), c = fr(x * 0.1031);
    const d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33); a += d; b += d; c += d;
    return fr((a + b) * c);
  }
  function vn(x, y) {
    const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const a = h12(ix, iy), b = h12(ix + 1, iy), c = h12(ix, iy + 1), d = h12(ix + 1, iy + 1);
    return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v;
  }
  const fb = (x, y) => vn(x, y) * 0.533 + vn(x * 2.03 + 17, y * 2.03 + 17) * 0.267 + vn(x * 4.1 + 31, y * 4.1 + 31) * 0.133 + vn(x * 8.3 + 5, y * 8.3 + 5) * 0.067;
  const gauss = (lon, lat, x, y, sx, sy) => { const dx = (lon - x) / sx, dy = (lat - y) / sy; return Math.exp(-(dx * dx + dy * dy)); };
  function coverBias(lon, lat) { let s = 0; for (const [x, y, sx, sy, a] of COVER) s += a * gauss(lon, lat, x, y, sx, sy); return s; }
  function bogBias(lon, lat) { let s = 0; for (const [x, y, sx, sy] of BOGS) s = Math.max(s, gauss(lon, lat, x, y, sx, sy)); return s; }
  /* Ātrie attālumi: punkti sadalīti režģa šūnās ar izmēru R. Tuvāk par R atbilde ir precīza,
     tālāk – vienkārši R (to lieto tikai sliekšņiem, kas visi ir mazāki par R). */
  function bucketPts(arr, R) {
    const m = new Map();
    for (let i = 0; i < arr.length; i += 2) {
      const key = Math.floor(arr[i] / R) + ',' + Math.floor(arr[i + 1] / R);
      let b = m.get(key); if (!b) m.set(key, b = []); b.push(arr[i], arr[i + 1]);
    }
    return { m, R };
  }
  function nearPts(B, x, z) {
    const R = B.R, cx = Math.floor(x / R), cz = Math.floor(z / R);
    let m = R * R;
    for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) {
      const b = B.m.get((cx + a) + ',' + (cz + c)); if (!b) continue;
      for (let i = 0; i < b.length; i += 2) { const dx = b[i] - x, dz = b[i + 1] - z, d = dx * dx + dz * dz; if (d < m) m = d; }
    }
    return Math.sqrt(m);
  }
  let COAST = null, COAST_B = null;    // jūras krasta punkti (projicēti) – kāpām un pludmalei
  function coastDist(x, z) {
    if (!COAST_B) COAST_B = bucketPts(COAST, 0.1);
    return nearPts(COAST_B, x, z);
  }
  let RIVER_PTS = null, RIVER_B = null;   // upju līnijas (projicētas), lai koki un mājas nestāv upē
  function riverDist(x, z) {
    const R = 0.02;
    if (!RIVER_B) {   // katrs upes posms – visās šūnās, kurām tas iet tuvāk par R
      RIVER_B = new Map();
      for (const L of RIVER_PTS) for (let i = 0; i < L.length - 2; i += 2) {
        const i0 = Math.floor((Math.min(L[i], L[i + 2]) - R) / R), i1 = Math.floor((Math.max(L[i], L[i + 2]) + R) / R);
        const j0 = Math.floor((Math.min(L[i + 1], L[i + 3]) - R) / R), j1 = Math.floor((Math.max(L[i + 1], L[i + 3]) + R) / R);
        for (let a = i0; a <= i1; a++) for (let c = j0; c <= j1; c++) {
          const key = a + ',' + c; let b = RIVER_B.get(key); if (!b) RIVER_B.set(key, b = []); b.push(L[i], L[i + 1], L[i + 2], L[i + 3]);
        }
      }
    }
    const b = RIVER_B.get(Math.floor(x / R) + ',' + Math.floor(z / R));
    let m = R * R;
    if (b) for (let i = 0; i < b.length; i += 4) {
      const ax = b[i], az = b[i + 1], bx = b[i + 2] - ax, bz = b[i + 3] - az;
      const t = Math.max(0, Math.min(1, ((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz)));
      const dx = x - ax - bx * t, dz = z - az - bz * t; m = Math.min(m, dx * dx + dz * dz);
    }
    return Math.sqrt(m);
  }
  // tuvākā pilsēta: [indekss, attālums]
  let CITY_XZ = null;
  function nearCity(x, z) {
    let bi = 0, bd = 1e9;
    CITY_XZ.forEach(([cx, cz], i) => { const d = Math.hypot(cx - x, cz - z) / CITIES[i][2]; if (d < bd) { bd = d; bi = i; } });
    return [bi, bd * CITIES[bi][2]];
  }

  function uplands(lon, lat) {
    let h = 0;
    for (const [x, y, s, a] of UPLANDS) { const dx = (lon - x) / s, dy = (lat - y) / (s * 0.62); h += a * Math.exp(-(dx * dx + dy * dy)); }
    return h;
  }
  /* ---------- Ezeru maska: krasta līnijas uzzīmē attēlā un izpludina, lai krasts ir gluds ----------
     R = ezers (0..1, krasts ap 0,5), G = plašāka josla lēzenam krastam. To pašu attēlu lieto ēnotājs. */
  function boxBlur(src, W, Hh, r) {
    const tmp = new Float32Array(src.length), out = new Float32Array(src.length), k = 1 / (2 * r + 1);
    for (let y = 0; y < Hh; y++) {
      const o = y * W; let s = 0;
      for (let i = -r; i <= r; i++) s += src[o + Math.min(W - 1, Math.max(0, i))];
      for (let x = 0; x < W; x++) { tmp[o + x] = s * k; s += src[o + Math.min(W - 1, x + r + 1)] - src[o + Math.max(0, x - r)]; }
    }
    for (let x = 0; x < W; x++) {
      let s = 0;
      for (let i = -r; i <= r; i++) s += tmp[Math.min(Hh - 1, Math.max(0, i)) * W + x];
      for (let y = 0; y < Hh; y++) { out[y * W + x] = s * k; s += tmp[Math.min(Hh - 1, y + r + 1) * W + x] - tmp[Math.max(0, y - r) * W + x]; }
    }
    return out;
  }
  let LM = null;
  function lakeMask() {
    if (LM) return LM;
    const [x0] = proj(20.9, 0), [x1] = proj(28.3, 0), [, z0] = proj(0, 58.12), [, z1] = proj(0, 55.64);
    const W = innerWidth < 700 ? 1024 : 1536, Hh = Math.round(W * (z1 - z0) / (x1 - x0));
    const cv = document.createElement('canvas'); cv.width = W; cv.height = Hh;
    const g = cv.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#fff';   // nolasa uzreiz – atmiņā, ne grafikas kartē
    const toPx = ([lon, lat]) => { const [x, z] = proj(lon, lat); return [(x - x0) / (x1 - x0) * W, (z - z0) / (z1 - z0) * Hh]; };
    const cent = [], level = [];
    LAKES.forEach(([, pts]) => {
      const P = pts.map(toPx), n = P.length;
      const mid = i => [(P[i][0] + P[(i + 1) % n][0]) / 2, (P[i][1] + P[(i + 1) % n][1]) / 2];
      g.beginPath();
      const m0 = mid(n - 1); g.moveTo(m0[0], m0[1]);
      for (let i = 0; i < n; i++) { const q = mid(i); g.quadraticCurveTo(P[i][0], P[i][1], q[0], q[1]); }
      g.fill();
      const lon = pts.reduce((s, p) => s + p[0], 0) / n, lat = pts.reduce((s, p) => s + p[1], 0) / n, [cx, cz] = proj(lon, lat);
      cent.push([cx, cz]);
      level.push(Math.max(0, Math.min(...pts.map(([a, b]) => { const [px, pz] = proj(a, b); return baseHeight(a, b, px, pz); }), baseHeight(lon, lat, cx, cz)) - 0.015));
    });
    const src = g.getImageData(0, 0, W, Hh).data, a = new Float32Array(W * Hh);
    for (let i = 0; i < a.length; i++) a[i] = src[i * 4] / 255;
    const sharp = boxBlur(boxBlur(a, W, Hh, 1), W, Hh, 1), wide = boxBlur(boxBlur(sharp, W, Hh, 7), W, Hh, 7);
    const data = new Uint8Array(W * Hh * 4);
    for (let i = 0; i < a.length; i++) { data[i * 4] = sharp[i] * 255; data[i * 4 + 1] = wide[i] * 255; data[i * 4 + 3] = 255; }
    const tex = new THREE.DataTexture(data, W, Hh, THREE.RGBAFormat);
    tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false; tex.needsUpdate = true;
    LM = { x0, z0, sx: 1 / (x1 - x0), sz: 1 / (z1 - z0), W, H: Hh, sharp, wide, tex, cent, level };
    return LM;
  }
  function maskAt(arr, x, z) {
    const M = lakeMask(), fx = (x - M.x0) * M.sx * M.W - 0.5, fz = (z - M.z0) * M.sz * M.H - 0.5;
    const i = Math.floor(fx), j = Math.floor(fz);
    if (i < 0 || j < 0 || i >= M.W - 1 || j >= M.H - 1) return 0;
    const u = fx - i, v = fz - j, k = j * M.W + i;
    return (arr[k] * (1 - u) + arr[k + 1] * u) * (1 - v) + (arr[k + M.W] * (1 - u) + arr[k + M.W + 1] * u) * v;
  }
  const lakeAt = (x, z) => maskAt(lakeMask().sharp, x, z);
  // 0..1 – ezers (krasts ap 0,5)
  function lakeAmt(lon, lat) { const [x, z] = proj(lon, lat); return lakeAt(x, z); }
  let BORDER = null, BORDER_B = null;   // robežas punkti (projicēti), attāluma aprēķinam (precīzs līdz 0,16)
  function borderDist(x, z) {
    if (!BORDER_B) BORDER_B = bucketPts(BORDER, 0.16);
    return nearPts(BORDER_B, x, z);
  }
  // reljefa augstums 0..~1.1 (pie robežas izlīdzināts, lai sakristu ar plātnes malu)
  function baseHeight(lon, lat, x, z) {
    const h = uplands(lon, lat) * (0.75 + 0.5 * fbm(lon * 2.2, lat * 3.6)) + 0.1 * fbm(lon * 9, lat * 15) - 0.04;
    return Math.max(0, h) * smooth(0, 0.16, borderDist(x, z));
  }
  // ezera ūdens līmenis = zeme ezera vidū; krasti lēzeni nolaižas līdz tam (bez bedrēm augstienēs)
  function height(lon, lat, x, z) {
    const h = baseHeight(lon, lat, x, z);
    const M = lakeMask(), w = maskAt(M.wide, x, z);
    if (w < 0.004) return h;
    let best = 0, bd = 1e9;
    M.cent.forEach(([cx, cz], i) => { const d = (cx - x) ** 2 + (cz - z) ** 2; if (d < bd) { bd = d; best = i; } });
    const a = Math.max(smooth(0.004, 0.5, w), smooth(0.05, 0.5, maskAt(M.sharp, x, z)));
    return h + (Math.min(h, M.level[best]) - h) * a;
  }
  // zeme ir līdzena – visur viens augstums (kalnu nav)
  function elev() { return BASE + 0.004; }

  // Latvijas iekšpuse rindai (ātrāk nekā katram punktam atsevišķi)
  // robežas malas sadalītas joslās pēc platuma – katram platumam jāpārbauda tikai savas joslas malas
  let EDGES = null;
  function edgeBands() {
    const r = LATVIA_OUTLINE, NB = 256;
    let lo = 1e9, hi = -1e9;
    r.forEach(([, y]) => { lo = Math.min(lo, y); hi = Math.max(hi, y); });
    const k = NB / (hi - lo + 1e-9), bands = Array.from({ length: NB }, () => []);
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
      const a = Math.min(r[i][1], r[j][1]), b = Math.max(r[i][1], r[j][1]);
      const b0 = Math.max(0, Math.floor((a - lo) * k)), b1 = Math.min(NB - 1, Math.floor((b - lo) * k));
      for (let q = b0; q <= b1; q++) bands[q].push(i, j);
    }
    return { lo, k, NB, bands };
  }
  function rowCrossings(lat) {
    const r = LATVIA_OUTLINE, xs = [];
    if (!EDGES) EDGES = edgeBands();
    const q = Math.floor((lat - EDGES.lo) * EDGES.k);
    if (q < 0 || q >= EDGES.NB) return xs;
    const E = EDGES.bands[q];
    for (let e = 0; e < E.length; e += 2) {
      const [xi, yi] = r[E[e]], [xj, yj] = r[E[e + 1]];
      if ((yi > lat) !== (yj > lat)) xs.push((xj - xi) * (lat - yi) / (yj - yi) + xi);
    }
    return xs.sort((a, b) => a - b);
  }
  const insideRow = (xs, lon) => { let c = 0; for (const v of xs) { if (v < lon) c++; else break; } return c % 2 === 1; };
  function inside(lon, lat) { return insideRow(rowCrossings(lat), lon); }

  let renderer, scene, camera, controls, canvas, labelsEl, clock;
  let terrain, landPoints, slab, slabMats, outline, rivers = [], sea, shadow, pool;
  const pins = [];
  const labels = [];
  const cam = { px: 0, py: 18, pz: 0.01, tx: 0, ty: 0, tz: 0, shift: 0, shiftY: 0 };
  // kino kamera, kas pielido pie izvēlētā notikuma
  const cine = { on: false, free: false, id: null, tw: null, landedAt: 0, T: new THREE.Vector3(), pos: new THREE.Vector3(), look: new THREE.Vector3() };
  let freeCb = null;
  const curLook = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  let landCb = null, shocks = [];
  const focus = { amt: 0 };
  let mode = 'story';        // 'story' | 'explore'
  let picked = null, listHover = null, selected = null, pickCb = null, hoverCb = null;
  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2(-9, -9);
  let pointerDown = null;

  /* ---------- Faktūras ---------- */
  function radialTexture(stops, size = 256) {
    const c = document.createElement('canvas'); c.width = c.height = size;
    const g = c.getContext('2d'), gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    stops.forEach(([o, col]) => gr.addColorStop(o, col));
    g.fillStyle = gr; g.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(c); tex.encoding = THREE.sRGBEncoding; return tex;
  }
  function seaTexture(w, d) {
    // jūra zilganā tonī, kaimiņzemes – gaišas; viss izgaist uz malām
    const S = 1024, c = document.createElement('canvas'); c.width = S; c.height = Math.round(S * d / w);
    const g = c.getContext('2d');
    const toPx = ([lon, lat]) => { const [x, z] = proj(lon, lat); return [(x / w + 0.5) * c.width, (z / d + 0.5) * c.height]; };
    const poly = (pts, fill) => { g.beginPath(); pts.forEach((p, i) => { const [x, y] = toPx(p); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath(); g.fillStyle = fill; g.fill(); };
    g.fillStyle = '#E0E9D6'; g.fillRect(0, 0, c.width, c.height);
    g.filter = 'blur(' + Math.round(c.width / 40) + 'px)';   // mīksta krasta līnija
    poly(SEA, '#93C6DE');
    g.filter = 'none';
    // eliptiska izgaisana uz malām, lai plaknes stūri nav redzami
    g.globalCompositeOperation = 'destination-in';
    g.save(); g.translate(c.width / 2, c.height / 2); g.scale(c.width / c.height, 1);
    const gr = g.createRadialGradient(0, 0, c.height * 0.12, 0, 0, c.height * 0.5);
    gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.7, 'rgba(0,0,0,0.6)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(-c.height, -c.height, c.height * 2, c.height * 2); g.restore();
    const tex = new THREE.CanvasTexture(c); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 4; return tex;
  }

  // zemes slāņi plātnes sānos (velēna, augsne, māls, smilts)
  function strataTexture() {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 128;
    const g = c.getContext('2d');
    const bands = [[0, '#5E7040'], [0.07, '#4B3B2B'], [0.32, '#6E5538'], [0.58, '#8C7049'], [0.8, '#A48D64'], [1.01, '#A48D64']];
    for (let b = 0; b < bands.length - 1; b++) {
      const [y0, col] = bands[b], y1 = bands[b + 1][0];
      g.beginPath();
      for (let x = 0; x <= c.width; x += 8) { const y = y0 * c.height + (b ? Math.sin(x * 0.021 + b * 3) * 2.5 + Math.sin(x * 0.07 + b) * 1.2 : 0); x ? g.lineTo(x, y) : g.moveTo(x, y); }
      g.lineTo(c.width, y1 * c.height + 3); g.lineTo(0, y1 * c.height + 3); g.closePath();
      g.fillStyle = col; g.fill();
    }
    for (let i = 0; i < 5000; i++) {   // graudainums
      g.fillStyle = Math.random() < 0.5 ? 'rgba(0,0,0,.12)' : 'rgba(255,240,210,.1)';
      g.fillRect(Math.random() * c.width, Math.random() * c.height, 1 + Math.random() * 2, 1 + Math.random() * 1.5);
    }
    const tex = new THREE.CanvasTexture(c); tex.encoding = THREE.sRGBEncoding;
    tex.wrapS = THREE.RepeatWrapping; tex.anisotropy = 8;
    // ExtrudeGeometry sānu UV: v = 1 - augstums → pārvēršam uz 0 (apakša) .. 1 (virsa)
    tex.repeat.set(0.9, -1 / BASE); tex.offset.set(0, 1 / BASE);
    return tex;
  }

  /* ---------- Reljefa ēnotājs: lauki, meži, purvi un ezeri tiek zīmēti katram pikselim ---------- */
  const LAND_GLSL = `
    #define NC ${NC}
    varying vec4 vLand; varying vec2 vP;
    float h12(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
    float vn(vec2 p) { vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
      return mix(mix(h12(i), h12(i + vec2(1.0, 0.0)), u.x), mix(h12(i + vec2(0.0, 1.0)), h12(i + vec2(1.0, 1.0)), u.x), u.y); }
    float fb(vec2 p) { return vn(p) * 0.533 + vn(p * 2.03 + 17.0) * 0.267 + vn(p * 4.1 + 31.0) * 0.133 + vn(p * 8.3 + 5.0) * 0.067; }
    vec3 srgb(vec3 c) { return pow(c, vec3(2.2)); }
    uniform float uThr, uWb; uniform vec4 uWa; uniform vec4 uCity[NC]; uniform float uCityA[NC];
    uniform sampler2D uLake; uniform vec4 uLakeT;
    varying vec2 vSoil; varying float vFarm;
    // viens lauku raksts: šūnas q telpā ar robežām (dzīvžogi > 0, lauku ceļi < 0)
    vec3 parcels(vec2 q, float seed, float hedgeK, float kolhoz, float homes) {
      vec2 id = floor(q), f = fract(q);
      float r = h12(id + seed);
      // rapsis, nobriedis graudaugs, zaļa sēja, siena pļava, uzarts lauks
      vec3 cell = kolhoz > 0.5
        ? (r < 0.40 ? vec3(0.70, 0.62, 0.36) : r < 0.78 ? vec3(0.30, 0.44, 0.17) : vec3(0.46, 0.36, 0.24))
        : (r < 0.04 ? vec3(0.80, 0.70, 0.20) : r < 0.24 ? vec3(0.70, 0.62, 0.36) : r < 0.56 ? vec3(0.30, 0.44, 0.17) : r < 0.82 ? vec3(0.24, 0.37, 0.15) : vec3(0.47, 0.37, 0.25));
      cell *= 0.92 + 0.16 * h12(id + 3.7 + seed);
      vec2 fw = fwidth(q) + 1e-4;
      // vagas / sējas rindas – katram laukam savā virzienā
      float fr = h12(id + 5.3 + seed) < 0.5 ? f.x : f.y, ffw = (h12(id + 5.3 + seed) < 0.5 ? fw.x : fw.y) * 46.0;
      float furrow = (0.5 + 0.5 * sin(fr * 46.0 * 6.2832)) * (1.0 - smoothstep(0.25, 0.6, ffw));
      cell *= 1.0 - furrow * (r > 0.82 ? 0.16 : 0.07);
      float edgePx = min(min(f.x, 1.0 - f.x) / fw.x, min(f.y, 1.0 - f.y) / fw.y);
      float hedge = (1.0 - smoothstep(0.5, 1.5, edgePx)) * step(0.35, h12(id + 8.8));
      float fd = 1.0 - smoothstep(0.1, 0.3, max(fw.x, fw.y));   // tālumā sīkās detaļas izgaist (bez mirgošanas)
      vec3 edgeC = hedgeK > 0.0 ? mix(cell, vec3(0.30, 0.42, 0.22), hedgeK) : mix(cell, vec3(0.80, 0.76, 0.62), -hedgeK);
      vec3 c = mix(cell, edgeC, hedge);
      // viensētas: koku puduris ar māju dažu lauku stūrī
      float hs = homes * step(h12(id + 9.1), 0.22) * (1.0 - smoothstep(0.09, 0.16, length((f - vec2(0.22, 0.25)) * vec2(1.0, fw.x / fw.y))));
      c = mix(c, vec3(0.20, 0.32, 0.17), hs);
      return mix(vec3(0.36, 0.44, 0.22), c, fd);
    }
    // dabiska zāle: tumši zaļa pļava ar sausākiem laukumiem, ziediem, krūmiem un ganību takām
    vec3 grassTex(vec2 p, float wet) {
      vec2 q1 = p * 380.0; float d1 = 1.0 - smoothstep(0.3, 0.8, max(fwidth(q1.x), fwidth(q1.y)));
      vec2 q2 = p * 110.0; float d2 = 1.0 - smoothstep(0.3, 0.8, max(fwidth(q2.x), fwidth(q2.y)));
      vec3 g = mix(vec3(0.13, 0.25, 0.10), vec3(0.21, 0.34, 0.13), fb(p * 16.0));
      g = mix(g, vec3(0.30, 0.36, 0.16), smoothstep(0.62, 0.85, vn(p * 40.0 + 7.0)) * 0.45);    // sausāki pakalni
      g *= 0.9 + 0.2 * mix(0.5, vn(q1), d1);                                                       // zāles kušķi
      float fl = step(0.975, h12(floor(q1))) * d1 * smoothstep(0.45, 0.7, vn(p * 9.0 + 3.0));      // pļavas ziedi
      g = mix(g, h12(floor(q1) + 1.3) < 0.5 ? vec3(0.88, 0.80, 0.30) : vec3(0.88, 0.88, 0.82), fl * 0.45);
      float sh = smoothstep(0.70, 0.76, vn(q2 + 11.0)) * mix(0.6, 1.0, d2);                          // krūmi un koku puduri
      g = mix(g, vec3(0.07, 0.16, 0.07), sh * 0.85);
      g = mix(g, vec3(0.32, 0.38, 0.22), wet * 0.55 * (0.7 + 0.3 * vn(q2)));                       // mitras grīšļu pļavas pie ūdens
      return g;
    }
    vec3 landColor(vec2 p, vec4 d, out float forestM, out float detail) {
      d.w = texture2D(uLake, (p - uLakeT.xy) * uLakeT.zw).r;   // ezeri no maskas (precīzāk nekā tīkla virsotnēs)
      vec2 w = vec2(vn(p * 1.7), vn(p * 1.7 + 9.3)) - 0.5;
      float o = vn(p * 2.4 + 40.0), ob = floor(o * 3.0) * 7.31;
      vec3 field = vec3(0.0);
      // senatne: dabiskas pļavas un nelieli līdumi
      if (uWa.x > 0.001) {
        float cl = smoothstep(0.66, 0.7, vn(p * 70.0 + w * 20.0));
        field += uWa.x * mix(grassTex(p, 0.0), vec3(0.58, 0.52, 0.30), cl * 0.6);
      }
      // muižu laiki: garas, šauras zemnieku sloksnes
      if (uWa.y > 0.001) field += uWa.y * parcels(p * (o < 0.5 ? vec2(150.0, 13.0) : vec2(13.0, 150.0)) + w * 14.0 + ob, 1.0, 0.25, 0.0, 0.0);
      // viensētu laiki: sīkas parceles ar dzīvžogiem un mājām
      if (uWa.z > 0.001) {
        vec2 sc = o < 0.36 ? vec2(46.0, 19.0) : o < 0.64 ? vec2(19.0, 52.0) : vec2(32.0, 32.0);
        field += uWa.z * parcels(p * sc + w * 9.0 + ob, 0.0, 0.8, 0.0, 1.0);
      }
      // padomju kolhozi: milzīgi vienveidīgi lauki ar lauku ceļiem
      if (uWa.w > 0.001) field += uWa.w * parcels(p * vec2(10.0, 8.0) + w * 3.0 + ob, 5.0, -0.7, 1.0, 0.0);
      // mūsdienas: vidēji lauki, daļa aizaug
      if (uWb > 0.001) {
        vec2 sc = o < 0.36 ? vec2(14.0, 8.0) : o < 0.64 ? vec2(7.0, 15.0) : vec2(10.0, 10.0);
        vec2 q = p * sc + w * 9.0 + ob;
        vec3 m = parcels(q, 7.0, 0.45, 0.0, 0.35);
        float ab = step(0.83, h12(floor(q) + 2.2));
        m = mix(m, mix(vec3(0.24, 0.38, 0.16), vec3(0.14, 0.27, 0.12), vn(p * 300.0)), ab * 0.85);
        field += uWb * m;
      }
      float wetM = smoothstep(0.02, 0.25, texture2D(uLake, (p - uLakeT.xy) * uLakeT.zw).g);
      float farmM = smoothstep(0.5, 0.56, vFarm + (fb(p * 6.0 + 70.0) - 0.5) * 0.7);
      field = mix(grassTex(p, wetM), field, farmM * (1.0 - uWa.x));
      field *= 0.9 + 0.2 * fb(p * 2.3);
      // meži ar koku vainagu faktūru (priedes pie jūras un smiltīs, egles un lapu koki citur)
      float fm = d.x + (fb(p * 48.0) - 0.5) * 0.12, fwm = fwidth(fm) + 0.006;
      forestM = smoothstep(uThr - fwm, uThr + fwm, fm);
      vec2 cp = p * 150.0;
      detail = 1.0 - smoothstep(0.2, 0.6, max(fwidth(cp.x), fwidth(cp.y)));
      float canopy = mix(0.5, vn(cp) * 0.65 + vn(cp * 2.1) * 0.35, detail);
      vec3 forest = mix(vec3(0.11, 0.24, 0.13), vec3(0.22, 0.38, 0.19), canopy);
      forest = mix(forest, vec3(0.08, 0.19, 0.12), smoothstep(0.5, 0.75, vn(p * 8.0)) * 0.7);
      forest = mix(forest, vec3(0.15, 0.27, 0.19), vSoil.y * 0.6);
      vec3 c = mix(field, forest, forestM);
      // purvi: rūsgani sūnu klaji ar tumšiem lāmu ezeriņiem
      float bm = smoothstep(0.55, 0.65, d.y + (fb(p * 36.0) - 0.5) * 0.12);
      vec3 bog = mix(vec3(0.62, 0.52, 0.33), vec3(0.50, 0.50, 0.33), vn(p * 90.0));
      bog = mix(bog, vec3(0.20, 0.26, 0.24), smoothstep(0.78, 0.82, vn(p * 220.0)) * detail);
      c = mix(c, bog, bm * 0.9);
      forestM *= 1.0 - bm * 0.85;
      // pilsētas: ielu tīkls (katrai pilsētai savā virzienā, ik pa 4 kvartāliem plata maģistrāle), jumti, parki
      float n = vn(p * 30.0) - 0.5, um = 0.0, old = 0.0, ba = 0.0; vec2 bc = vec2(0.0);
      for (int i = 0; i < NC; i++) {
        vec4 cc = uCity[i];
        vec2 dv = p - cc.xy;
        if (cc.z < 0.001 || dot(dv, dv) > cc.z * cc.z * 1.6) continue;   // tālu no pilsētas – nekas nemainās
        float dd = length(dv) + n * cc.z * 0.45;
        float cw = 1.0 - smoothstep(cc.z * 0.65, cc.z, dd);
        if (cw > um) { um = cw; bc = cc.xy; ba = uCityA[i]; }
        old = max(old, 1.0 - smoothstep(cc.w * 0.7, cc.w, dd));
      }
      if (um > 0.001) {
        vec2 rp = p - bc; float cs = cos(ba), sn = sin(ba);
        vec2 lq = vec2(cs * rp.x - sn * rp.y, sn * rp.x + cs * rp.y) * ${(1 / STREET).toFixed(4)};
        vec2 lfw = fwidth(lq) + 1e-4, ln = floor(lq + 0.5), dl = abs(lq - ln);
        vec2 av = vec2(step(mod(ln.x, 4.0), 0.5), step(mod(ln.y, 4.0), 0.5));
        vec2 hw = mix(vec2(0.055), vec2(0.11), av);
        vec2 sl = 1.0 - smoothstep(hw - lfw * 0.6, hw + lfw * 0.6, dl);
        float street = max(sl.x, sl.y), avenue = max(sl.x * av.x, sl.y * av.y);
        float sfd = 1.0 - smoothstep(0.25, 0.6, max(lfw.x, lfw.y));
        vec2 uq = lq * 4.0, uid = floor(uq), ufw = fwidth(uq);
        float ur = h12(uid + 2.0);
        vec3 roof = mix(vec3(0.58, 0.58, 0.57), vec3(0.72, 0.69, 0.63), ur);
        roof = mix(roof, vec3(0.70, 0.38, 0.27) * (0.85 + 0.3 * ur), old);
        roof = ur < 0.12 ? vec3(0.40, 0.55, 0.30) : roof;
        float ufd = 1.0 - smoothstep(0.15, 0.4, max(ufw.x, ufw.y));
        vec3 blockC = mix(mix(vec3(0.64, 0.62, 0.58), vec3(0.66, 0.50, 0.40), old), roof, ufd);
        vec3 road = mix(vec3(0.82, 0.80, 0.75), vec3(0.46, 0.46, 0.45), avenue);
        vec3 urban = mix(blockC, road, street * mix(0.35, 1.0, sfd));
        c = mix(c, urban, um);
        forestM *= 1.0 - um;
      }
      // pludmale un kāpas
      float sand = smoothstep(0.55, 0.75, vSoil.x + (vn(p * 80.0) - 0.5) * 0.15);
      c = mix(c, vec3(0.88, 0.83, 0.66), sand);
      forestM *= 1.0 - sand;
      // augstienes
      c *= mix(vec3(1.0), vec3(0.93, 0.97, 0.86), smoothstep(0.35, 0.8, d.z) * 0.7);
      c = mix(c, vec3(0.64, 0.63, 0.45), smoothstep(0.85, 1.1, d.z) * 0.3);
      // ezeri ar gaišu krastu
      float lm = smoothstep(0.4, 0.6, d.w + (vn(p * 60.0) - 0.5) * 0.08);
      c = mix(c, vec3(0.80, 0.78, 0.60), smoothstep(0.2, 0.4, d.w) * (1.0 - lm) * 0.6);
      c = mix(c, mix(vec3(0.18, 0.50, 0.72), vec3(0.32, 0.64, 0.82), vn(p * 25.0)), lm);
      forestM *= 1.0 - lm;
      return srgb(c);
    }`;
  const BUMP_GLSL = `
    {
      vec2 P = vP * 140.0; float e = 0.35;
      float b0 = vn(P), bx = vn(P + vec2(e, 0.0)), bz = vn(P + vec2(0.0, e));
      vec3 bw = vec3(bx - b0, 0.0, bz - b0) / e * (0.5 * gForest + 0.1) * gDetail;
      normal = normalize(normal - (viewMatrix * vec4(bw, 0.0)).xyz);
    }`;
  // kopīgie laika "uniformi" – tos maina setYear()
  const U = {
    uThr: { value: 0.5 }, uWa: { value: new THREE.Vector4(0, 0, 0, 0) }, uWb: { value: 1 },
    uCity: { value: CITIES.map(() => new THREE.Vector4()) }, uSoviet: { value: 1 },
    uCityA: { value: CITY_A }, uLake: { value: null }, uLakeT: { value: new THREE.Vector4() },
    uGrow: { value: reduced ? 1 : 0 }, uHole: { value: new THREE.Vector3(0, 0, -1) },
    uTime: { value: 0 }, uClouds: { value: Array.from({ length: 12 }, () => new THREE.Vector4(0, 0, 1, 0)) }, uCloudK: { value: 0.32 }
  };
  function terrainMaterial() {
    const m = new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, transparent: true });
    m.extensions = { derivatives: true };
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, { uThr: U.uThr, uWa: U.uWa, uWb: U.uWb, uCity: U.uCity, uCityA: U.uCityA, uLake: U.uLake, uLakeT: U.uLakeT, uClouds: U.uClouds, uCloudK: U.uCloudK });
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec4 aLand;\nattribute vec2 aSoil;\nattribute float aFarm;\nvarying vec4 vLand;\nvarying vec2 vP;\nvarying vec2 vSoil;\nvarying float vFarm;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLand = aLand; vP = position.xz; vSoil = aSoil; vFarm = aFarm;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\n' + LAND_GLSL + CLOUD_GLSL)
        .replace('#include <color_fragment>', 'float gForest = 0.0, gDetail = 0.0;\ndiffuseColor.rgb = landColor(vP, vLand, gForest, gDetail) * cloudShade(vP);')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + BUMP_GLSL);
    };
    m.customProgramCacheKey = () => 'terrain';
    return m;
  }
  // instancēm (kokiem, mājām): izmērs atkarīgs no gada; tas pats arī ēnu dziļuma materiālam
  function instanced(mat, kind) {
    const vs = kind === 'tree' ? `
      float tS = smoothstep(uThr, uThr + 0.025, aT.x) * uGrow;
      vec4 tc = uCity[int(aT.y + 0.5)];
      tS *= smoothstep(tc.z * 0.85, tc.z * 0.85 + 0.02, aT.z);
      tS *= smoothstep(uHole.z, uHole.z + 0.05, distance(instanceMatrix[3].xz, uHole.xy));
      transformed *= tS;
      // vējš: koka galotne šūpojas, brīžiem stiprākas brāzmas
      vec2 wp = instanceMatrix[3].xz;
      float gust = 0.55 + 0.45 * sin(uTime * 0.35 + wp.x * 0.8 - wp.y * 0.5);
      float sw = (sin(uTime * 1.7 + wp.x * 37.0 + wp.y * 23.0) * 0.07 + sin(uTime * 3.1 + wp.x * 11.0) * 0.025) * gust;
      transformed.x += sw * transformed.y * transformed.y; transformed.z += sw * 0.5 * transformed.y * transformed.y;
      vCW = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xz;` : `
      vec4 tc = uCity[int(aT.x + 0.5)];
      float tS = (1.0 - smoothstep(tc.z * 0.8, tc.z * 0.95 + 0.001, aT.y)) * uGrow;
      tS *= mix(1.0, uSoviet, step(0.5, aT.z));
      tS *= smoothstep(uHole.z, uHole.z + 0.05, distance(instanceMatrix[3].xz, uHole.xy));
      transformed *= tS;
      vCW = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xz;`;
    const hook = (m, key) => {
      m.onBeforeCompile = sh => {
        Object.assign(sh.uniforms, { uThr: U.uThr, uCity: U.uCity, uSoviet: U.uSoviet, uGrow: U.uGrow, uHole: U.uHole, uTime: U.uTime, uClouds: U.uClouds, uCloudK: U.uCloudK });
        sh.vertexShader = sh.vertexShader
          .replace('#include <common>', `#include <common>\nattribute vec3 aT;\nuniform float uThr, uSoviet, uGrow, uTime;\nuniform vec3 uHole;\nuniform vec4 uCity[${NC}];\nvarying vec2 vCW;`)
          .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + vs);
        sh.fragmentShader = sh.fragmentShader
          .replace('#include <common>', '#include <common>\nvarying vec2 vCW;\n' + CLOUD_GLSL)
          .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= cloudShade(vCW);');
      };
      m.customProgramCacheKey = () => key;
    };
    hook(mat, kind);
    const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
    hook(depth, kind + '-depth');
    return depth;
  }

  /* ---------- Daļiņu ēnotājs (ievada animācijai) ---------- */
  const pointVS = `
    attribute vec3 aStart; attribute float aRnd; attribute vec3 aCol;
    uniform float uProgress, uTime, uPixel, uSize;
    varying vec3 vCol; varying float vT;
    void main() {
      float t = clamp(uProgress * 1.7 - aRnd * 0.7, 0.0, 1.0);
      t = 1.0 - pow(1.0 - t, 3.0);
      vec3 p = mix(aStart, position, t);
      p.y += sin(uTime * 0.8 + aRnd * 40.0) * 0.06 * (1.0 - t);
      vCol = aCol; vT = t;
      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      gl_PointSize = uSize * uPixel * (1.0 + (1.0 - t) * 1.5) / -mv.z;
      gl_Position = projectionMatrix * mv;
    }`;
  const pointFS = `
    uniform vec3 uFly; uniform float uFade;
    varying vec3 vCol; varying float vT;
    void main() {
      float r = length(gl_PointCoord - 0.5);
      if (r > 0.5) discard;
      float a = smoothstep(0.5, 0.15, r) * (0.4 + 0.6 * vT) * uFade;
      gl_FragColor = vec4(mix(uFly, vCol, smoothstep(0.4, 1.0, vT)), a);
    }`;

  function buildLand() {
    const pts = LATVIA_OUTLINE.map(([lon, lat]) => proj(lon, lat));
    BORDER = new Float32Array(pts.filter((_, i) => i % 3 === 0).flat());
    COAST = new Float32Array(LATVIA_OUTLINE.filter(([lon, lat], i) => i % 2 === 0 && ((lon < 21.32 && lat > 56.08) || (lat > 56.95 && lon < 24.45 && lat < 57.86)))
      .map(([lon, lat]) => proj(lon, lat)).flat());
    RIVER_PTS = RIVERS.map(([, , line]) => line.map(([lon, lat]) => proj(lon, lat)).flat());
    CITY_XZ = CITIES.map(([lon, lat]) => proj(lon, lat));
    const sandy = (lon, lat) => gauss(lon, lat, 24.45, 57.12, 0.35, 0.13) + gauss(lon, lat, 27.25, 55.92, 0.35, 0.1) * 0.8 + gauss(lon, lat, 22.2, 57.45, 0.5, 0.15) * 0.6;

    // 1) Reljefa tīkls
    const step = innerWidth < 700 ? 0.045 : 0.026;
    const [x0] = proj(20.9, 0), [x1] = proj(28.3, 0), [, z0] = proj(0, 58.12), [, z1] = proj(0, 55.64);
    const nx = Math.ceil((x1 - x0) / step) + 1, nz = Math.ceil((z1 - z0) / step) + 1;
    const pos = new Float32Array(nx * nz * 3), col = new Float32Array(nx * nz * 3), ins = new Uint8Array(nx * nz);
    const land = new Float32Array(nx * nz * 4);   // ēnotājam: mežs, purvs, augstums, ezers
    const soil = new Float32Array(nx * nz * 2);   // pludmale, priežu sils
    const farm = new Float32Array(nx * nz);       // aramzemes iespēja (Zemgale – visvairāk)
    const scores = [];
    const c = new THREE.Color(), cTmp = new THREE.Color(), pal = {};
    for (const k in LAND) pal[k] = new THREE.Color(LAND[k]);
    const pStart = [], pPos = [], pRnd = [], pCol = [];
    for (let j = 0; j < nz; j++) {
      const z = z0 + j * step, lat = unproj(0, z)[1], xs = rowCrossings(lat);
      for (let i = 0; i < nx; i++) {
        const x = x0 + i * step, lon = unproj(x, 0)[0], k = j * nx + i;
        const isIn = insideRow(xs, lon);
        ins[k] = isIn ? 1 : 0;
        // ārpus Latvijas punkti nav nevienā trijstūrī – tiem vajag tikai vietu
        if (!isIn) { pos[k * 3] = x; pos[k * 3 + 1] = BASE + 0.004; pos[k * 3 + 2] = z; continue; }
        let h = 0;
        if (isIn) h = height(lon, lat, x, z);
        pos[k * 3] = x; pos[k * 3 + 1] = BASE + 0.004; pos[k * 3 + 2] = z;   // līdzens; h tikai purvu izvietojumam
        // zemes veidi ēnotājam + aptuvena krāsa ievada daļiņām
        // meža "vērtējums": troksnis + reālie mežu/lauku apgabali + kāpu sili − pilsētu apkārtne
        let f = (fbm(lon * 6.5 + 11, lat * 11 + 4) * 0.75 + noise(lon * 22, lat * 38) * 0.25) * 0.65;
        let bog = 0, lk = 0, sand = 0, pine = 0;
        if (isIn) {
          f += coverBias(lon, lat);
          const cd = coastDist(x, z);
          sand = COAST.length ? 1 - smooth(0.004, 0.026, cd) : 0;
          pine = Math.min(1, (1 - smooth(0.02, 0.1, cd)) + sandy(lon, lat) * 0.7);
          f += 0.32 * (1 - smooth(0.02, 0.1, cd)) * (1 - sand);
          const [ci, cdist] = nearCity(x, z), cr = CITIES[ci][2];
          f -= 0.22 * (1 - smooth(cr, cr * 2.6, cdist)) * Math.min(1, cr / 0.04);
          bog = Math.max(bogBias(lon, lat) * 0.9, fbm(lon * 8 + 40, lat * 13 + 9) * 0.8 * (1 - smooth(0.2, 0.3, h)));
          lk = lakeAmt(lon, lat);
          if (lk < 0.3 && bog < 0.55) scores.push(f);
        }
        land[k * 4] = f; land[k * 4 + 1] = bog; land[k * 4 + 2] = 0; land[k * 4 + 3] = lk;
        soil[k * 2] = sand; soil[k * 2 + 1] = pine;
        farm[k] = 0.3 + 0.55 * gauss(lon, lat, 23.95, 56.55, 0.95, 0.24) + 0.25 * gauss(lon, lat, 22.55, 56.62, 0.35, 0.15)
          + 0.2 * gauss(lon, lat, 25.35, 57.40, 0.45, 0.2) + 0.18 * gauss(lon, lat, 26.30, 56.05, 0.45, 0.15) + 0.12 * gauss(lon, lat, 24.25, 56.95, 0.3, 0.1);
        if (lk > 0.5) c.copy(pal.lake);
        else {
          c.copy(pal.field).lerp(pal.meadow, noise(lon * 14, lat * 22));
          c.lerp(cTmp.copy(pal.forest).lerp(pal.forest2, noise(lon * 30, lat * 50)), smooth(0.36, 0.4, f));
        }
        c.convertSRGBToLinear();
        col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b;
        if (isIn && (i + j) % 2 === 0) {     // ievada daļiņas – katrs otrais punkts
          pPos.push(x, pos[k * 3 + 1] + 0.004, z);
          const a = Math.random() * Math.PI * 2, rad = 4 + Math.random() * 7;
          pStart.push(Math.cos(a) * rad, 1.5 + Math.random() * 5, Math.sin(a) * rad);
          pRnd.push(Math.random()); pCol.push(col[k * 3], col[k * 3 + 1], col[k * 3 + 2]);
        }
      }
    }
    const idx = [];
    for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const a = j * nx + i, b = a + 1, cc = a + nx, d = cc + 1;
      if (ins[a] && ins[cc] && ins[b]) idx.push(a, cc, b);
      if (ins[b] && ins[cc] && ins[d]) idx.push(b, cc, d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aLand', new THREE.BufferAttribute(land, 4));
    g.setAttribute('aSoil', new THREE.BufferAttribute(soil, 2));
    g.setAttribute('aFarm', new THREE.BufferAttribute(farm, 1));
    g.setIndex(idx);
    g.computeVertexNormals();
    const LMk = lakeMask(); U.uLake.value = LMk.tex; U.uLakeT.value.set(LMk.x0, LMk.z0, LMk.sx, LMk.sz);
    terrain = new THREE.Mesh(g, terrainMaterial());
    terrain.renderOrder = 1;
    terrain.receiveShadow = true; terrain.castShadow = true;
    scene.add(terrain);
    GRID = { x0, z0, step, nx, nz, pos, land, soil, ins };
    SCORES = Float32Array.from(scores).sort();

    // 2) Daļiņas, no kurām zeme saplūst ievadā
    const pg = new THREE.BufferGeometry();
    pg.setAttribute('position', new THREE.Float32BufferAttribute(pPos, 3));
    pg.setAttribute('aStart', new THREE.Float32BufferAttribute(pStart, 3));
    pg.setAttribute('aRnd', new THREE.Float32BufferAttribute(pRnd, 1));
    pg.setAttribute('aCol', new THREE.Float32BufferAttribute(pCol, 3));
    landPoints = new THREE.Points(pg, new THREE.ShaderMaterial({
      vertexShader: pointVS, fragmentShader: pointFS, transparent: true, depthWrite: false,
      uniforms: { uProgress: { value: reduced ? 1 : 0 }, uTime: { value: 0 }, uPixel: { value: renderer.getPixelRatio() },
        uSize: { value: 30 }, uFade: { value: reduced ? 0 : 1 }, uFly: { value: lin(0x2E4A33) } }
    }));
    landPoints.renderOrder = 3;
    landPoints.visible = !reduced;
    scene.add(landPoints);

    // 3) Plātne ar zemes slāni sānos
    const shape = new THREE.Shape();
    pts.forEach(([x, z], i) => i ? shape.lineTo(x, -z) : shape.moveTo(x, -z));
    const eg = new THREE.ExtrudeGeometry(shape, { depth: BASE, bevelEnabled: false, curveSegments: 1 });
    eg.rotateX(-Math.PI / 2);
    slabMats = [
      new THREE.MeshStandardMaterial({ color: lin(COL.cap), roughness: 0.95, transparent: true, side: THREE.DoubleSide }),
      new THREE.MeshStandardMaterial({ map: strataTexture(), roughness: 1, metalness: 0, transparent: true, side: THREE.DoubleSide, emissive: lin(0x2A2118), emissiveIntensity: 0.6 })
    ];
    slab = new THREE.Mesh(eg, slabMats);
    scene.add(slab);

    // 4) Robeža
    const bp = LATVIA_OUTLINE.map(([lon, lat]) => { const [x, z] = proj(lon, lat); return new THREE.Vector3(x, BASE + 0.007, z); });
    outline = new THREE.Line(new THREE.BufferGeometry().setFromPoints(bp), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 }));
    scene.add(outline);

    // 5) Jūra un kaimiņzemes (fona plakne) + ēna
    const W = 26, D = 17;
    sea = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshBasicMaterial({ map: seaTexture(W, D), transparent: true, depthWrite: false }));
    sea.rotation.x = -Math.PI / 2; sea.position.y = -0.02;
    scene.add(sea);
    shadow = new THREE.Mesh(new THREE.PlaneGeometry(13, 9), new THREE.MeshBasicMaterial({
      map: radialTexture([[0, 'rgba(40,52,40,0.45)'], [1, 'rgba(40,52,40,0)']]), transparent: true, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2; shadow.position.y = -0.01;
    scene.add(shadow);

    // 6) Gaismas loks, kas izceļ laikmeta apgabalu
    pool = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({
      map: radialTexture([[0, 'rgba(255,250,225,0.55)'], [0.5, 'rgba(255,250,225,0.18)'], [1, 'rgba(255,250,225,0)']]),
      transparent: true, depthWrite: false, depthTest: false, opacity: 0 }));
    pool.rotation.x = -Math.PI / 2; pool.position.y = BASE + 0.4; pool.renderOrder = 2;
    scene.add(pool);
  }

  /* ---------- 3D detaļas: koki, mājas, pilis, dzelzceļi ---------- */
  let GRID = null, SCORES = null, decor = null;
  const forts = [], rails = [], treeMeshes = [];
  // augstums un zemes dati tieši uz reljefa trijstūra
  function sampleGrid(x, z) {
    const G = GRID, fx = (x - G.x0) / G.step, fz = (z - G.z0) / G.step, i = Math.floor(fx), j = Math.floor(fz);
    if (i < 0 || j < 0 || i >= G.nx - 1 || j >= G.nz - 1) return null;
    const u = fx - i, v = fz - j, a = j * G.nx + i, b = a + 1, c = a + G.nx, d = c + 1;
    if (!(G.ins[a] && G.ins[b] && G.ins[c] && G.ins[d])) return null;
    const P = G.pos, y = u + v < 1 ? P[a * 3 + 1] + (P[b * 3 + 1] - P[a * 3 + 1]) * u + (P[c * 3 + 1] - P[a * 3 + 1]) * v
      : P[d * 3 + 1] + (P[c * 3 + 1] - P[d * 3 + 1]) * (1 - u) + (P[b * 3 + 1] - P[d * 3 + 1]) * (1 - v);
    const L = (arr, s, k) => (arr[a * s + k] * (1 - u) + arr[b * s + k] * u) * (1 - v) + (arr[c * s + k] * (1 - u) + arr[d * s + k] * u) * v;
    return { y, f: L(G.land, 4, 0), bog: L(G.land, 4, 1), lake: lakeAt(x, z), sand: L(G.soil, 2, 0), pine: L(G.soil, 2, 1) };
  }
  // vairākas ģeometrijas vienā, katrai sava krāsa (lineārā telpā)
  function mergeGeo(parts) {
    const P = [], N = [], C = [];
    parts.forEach(([geo, hex]) => {
      const g = geo.index ? geo.toNonIndexed() : geo, col = hex === null ? new THREE.Color(1, 1, 1) : lin(hex);
      const p = g.attributes.position.array, n = g.attributes.normal.array;
      for (let i = 0; i < p.length; i++) { P.push(p[i]); N.push(n[i]); }
      for (let i = 0; i < p.length / 3; i++) C.push(col.r, col.g, col.b);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    return g;
  }
  const at = (geo, x, y, z) => geo.translate(x, y, z);

  function buildTrees() {
    const mobile = innerWidth < 700, S = mobile ? 0.042 : 0.024;
    const kinds = {
      spruce: { geo: mergeGeo([[at(new THREE.CylinderGeometry(0.05, 0.06, 0.22, 4, 1, true), 0, 0.11, 0), '#5A4330'],
        [at(new THREE.ConeGeometry(0.34, 0.6, 6, 1, true), 0, 0.5, 0), null], [at(new THREE.ConeGeometry(0.24, 0.45, 6, 1, true), 0, 0.78, 0), null]]),
        cols: ['#284A2E', '#2F5534', '#22422A'], h: [0.032, 0.05], list: [] },
      pine: { geo: mergeGeo([[at(new THREE.CylinderGeometry(0.035, 0.045, 0.6, 4, 1, true), 0, 0.3, 0), '#8A5A3A'],
        [at(new THREE.IcosahedronGeometry(0.27, 0).scale(1, 0.62, 1), 0, 0.74, 0), null]]),
        cols: ['#3B5F38', '#456A3E', '#33573A'], h: [0.03, 0.046], list: [] },
      leaf: { geo: mergeGeo([[at(new THREE.CylinderGeometry(0.04, 0.05, 0.36, 4, 1, true), 0, 0.18, 0), '#6B5340'],
        [at(new THREE.IcosahedronGeometry(0.34, 0), 0, 0.62, 0), null]]),
        cols: ['#4F7A3A', '#5F8A40', '#6C9446', '#4A6F36'], h: [0.024, 0.038], list: [] }
    };
    const [x0] = proj(20.9, 0), [x1] = proj(28.3, 0), [, z0] = proj(0, 58.12), [, z1] = proj(0, 55.64);
    for (let z = z0; z < z1; z += S) for (let x = x0; x < x1; x += S) {
      const r1 = h12(x * 913.1, z * 377.7), r2 = h12(x * 291.3 + 5, z * 711.9), r3 = h12(x * 57.1 + 9, z * 133.3);
      const px = x + (r1 - 0.5) * S * 0.9, pz = z + (r2 - 0.5) * S * 0.9;
      const s = sampleGrid(px, pz);
      if (!s || s.lake > 0.25 || s.bog > 0.55 || s.sand > 0.45) continue;
      if (riverDist(px, pz) < 0.016) continue;
      const score = s.f + (fb(px * 48, pz * 48) - 0.5) * 0.12;
      if (score < SCORES[0]) continue;
      const kind = r3 < s.pine * 0.9 ? 'pine' : vn(px * 8, pz * 8) > 0.5 - 0.15 * (r3 - 0.5) ? 'spruce' : 'leaf';
      const [ci, cd] = nearCity(px, pz);
      kinds[kind].list.push([px, s.y - 0.002, pz, r1, r2, r3, score, ci, cd]);
    }
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), ps = new THREE.Vector3(), col = new THREE.Color(), up = new THREE.Vector3(0, 1, 0);
    Object.values(kinds).forEach(K => {
      const n = K.list.length; if (!n) return;
      const mat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.85 });
      const depth = instanced(mat, 'tree');
      const mesh = new THREE.InstancedMesh(K.geo, mat, n);
      const aT = new Float32Array(n * 3);
      K.list.forEach(([x, y, z, r1, r2, r3, score, ci, cd], i) => {
        const hgt = K.h[0] + (K.h[1] - K.h[0]) * r2;
        q.setFromAxisAngle(up, r1 * 6.283);
        m4.compose(ps.set(x, y, z), q, sc.set(hgt * (0.85 + r3 * 0.3), hgt, hgt * (0.85 + r1 * 0.3)));
        mesh.setMatrixAt(i, m4);
        mesh.setColorAt(i, col.set(K.cols[Math.floor(r3 * K.cols.length) % K.cols.length]).convertSRGBToLinear().multiplyScalar(0.85 + r2 * 0.3));
        aT[i * 3] = score; aT[i * 3 + 1] = ci; aT[i * 3 + 2] = cd;
      });
      K.geo.setAttribute('aT', new THREE.InstancedBufferAttribute(aT, 3));
      mesh.customDepthMaterial = depth;
      mesh.castShadow = true; mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      treeMeshes.push(mesh); scene.add(mesh);
    });
  }

  function buildTowns() {
    const mobile = innerWidth < 700;
    // mājai jumts ir balts virsotņu krāsā → to iekrāso instances krāsa; sienas paliek savā krāsā
    const house = mergeGeo([[at(new THREE.BoxGeometry(1, 0.6, 1), 0, 0.3, 0), '#EDE6D6'],
      [at(new THREE.ConeGeometry(0.76, 0.5, 4, 1, true).rotateY(Math.PI / 4), 0, 0.85, 0), null]]);
    const block = mergeGeo([[at(new THREE.BoxGeometry(1, 1, 1), 0, 0.5, 0), '#D4D3CE']]);
    const spire = mergeGeo([[at(new THREE.BoxGeometry(0.6, 1.3, 0.6), 0, 0.65, 0), '#E2D7C2'],
      [at(new THREE.ConeGeometry(0.46, 1.7, 4, 1, true).rotateY(Math.PI / 4), 0, 2.15, 0), '#4F8A72']]);
    const lists = { house: [], block: [], spire: [] };
    CITIES.forEach((c, ci) => {
      const [cx, cz] = CITY_XZ[ci], r = c[2], old = c[4] === 'med' || c[4] === 'riga';
      let n = Math.round(Math.min(760, Math.max(10, r * r * 21000)) * (mobile ? 0.5 : 1));
      if (old) { const s = sampleGrid(cx, cz); if (s) lists.spire.push([cx, s.y, cz, ci, 0, 2, 0.5]); }
      // mājas stāv kvartālos starp ielām (tas pats ielu tīkls, ko zīmē ēnotājs)
      const A = CITY_A[ci], cs = Math.cos(A), sn = Math.sin(A), occ = new Map();
      const toWorld = (u, v) => [cx + (cs * u + sn * v) * STREET, cz + (-sn * u + cs * v) * STREET];
      for (let k = 0, tries = n * 3; k < tries && n > 0; k++) {
        const r1 = h12(ci * 31.7 + k * 1.37, k * 0.71), r2 = h12(k * 2.11 + 3, ci * 9.1), r3 = h12(k * 0.37 + ci, k * 5.3 + 1);
        const d0 = r * Math.pow(r1, 0.8), a = r2 * 6.283, x0 = Math.cos(a) * d0, z0 = Math.sin(a) * d0;
        const lu = (cs * x0 - sn * z0) / STREET, lv = (sn * x0 + cs * z0) / STREET, iu = Math.floor(lu), iv = Math.floor(lv);
        const side = lv - iv < 0.5 ? 0 : 1, sideKey = iu + ',' + iv + ',' + side;
        const core = old && d0 < r * (c[4] === 'riga' ? 0.16 : 0.3);
        const kind = !core && r3 < (c[4] === 'riga' ? 0.5 : c[4] === 'sov' ? 0.7 : 0.33) ? 'block' : 'house';
        const usd = lu - iu < 0.5 ? 0 : 1;
        if (kind === 'block' ? occ.has(sideKey) : occ.get(sideKey) === 'B' || occ.has(sideKey + ',' + usd)) continue;
        const [x, z] = toWorld(kind === 'block' ? iu + 0.5 : iu + (usd ? 0.71 : 0.29), iv + (side ? 0.71 : 0.29));
        const d = Math.hypot(x - cx, z - cz);
        const s = sampleGrid(x, z);
        if (!s || s.lake > 0.2 || s.sand > 0.5 || riverDist(x, z) < 0.013) continue;
        if (kind === 'block') occ.set(sideKey, 'B'); else { occ.set(sideKey, 'H'); occ.set(sideKey + ',' + usd, 1); }
        lists[kind].push([x, s.y, z, ci, d, kind === 'block' ? 1 : 0, r3, core, A]);
        n--;
      }
    });
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), ps = new THREE.Vector3(), col = new THREE.Color(), up = new THREE.Vector3(0, 1, 0);
    const roofs = ['#A4533A', '#B5623F', '#8E4A36', '#6E6A66', '#7C5A4A', '#5E6468'];
    [['house', house], ['block', block], ['spire', spire]].forEach(([name, geo]) => {
      const L = lists[name], n = L.length; if (!n) return;
      const mat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.8 });
      const depth = instanced(mat, 'bld');
      const base = mat.onBeforeCompile;
      mat.onBeforeCompile = sh => { base(sh); sh.vertexShader = sh.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\n#ifdef USE_INSTANCING_COLOR\nvColor.xyz = color.r * color.g * color.b > 0.99 ? instanceColor.xyz : color.xyz;\n#endif'); };
      const mesh = new THREE.InstancedMesh(geo, mat, n), aT = new Float32Array(n * 3);
      L.forEach(([x, y, z, ci, d, k, r3, core, ang], i) => {
        let sx, sy, sz;
        if (name === 'house') { const b = core ? 0.0072 : 0.0062; sx = b * (0.85 + r3 * 0.3); sz = b * (0.85 + (1 - r3) * 0.3); sy = b * (core ? 1.35 : 1.0) * (0.85 + r3 * 0.4); }
        else if (name === 'block') { sx = 0.0135; sz = 0.0062; sy = 0.012 + r3 * 0.014 * (CITIES[ci][4] === 'riga' ? 1.5 : 1); }
        else { sx = sz = 0.011; sy = 0.016; }
        q.setFromAxisAngle(up, name === 'spire' ? 0 : (ang || 0) + (name === 'house' ? Math.floor(r3 * 4) * 1.5708 : 0));
        m4.compose(ps.set(x, y - 0.002, z), q, sc.set(sx, sy, sz));
        mesh.setMatrixAt(i, m4);
        mesh.setColorAt(i, col.set(core ? roofs[Math.floor(r3 * 3)] : roofs[Math.floor(r3 * roofs.length) % roofs.length]).convertSRGBToLinear());
        aT[i * 3] = ci; aT[i * 3 + 1] = d; aT[i * 3 + 2] = k === 1 ? 1 : 0;
      });
      geo.setAttribute('aT', new THREE.InstancedBufferAttribute(aT, 3));
      mesh.customDepthMaterial = depth;
      mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false;
      scene.add(mesh);
    });
  }

  // pilskalni, pilis un drupas – parādās un sabrūk līdz ar gadu
  function buildForts() {
    decor = new THREE.Group(); decor.visible = reduced; scene.add(decor);
    const M = hex => new THREE.MeshStandardMaterial({ color: lin(hex), flatShading: true, roughness: 0.9 });
    const stone = M('#B4AA98'), dark = M('#857C6E'), red = M('#A4473A'), wood = M('#7A5A3C'), grass = M('#6F8F4E'), yellow = M('#E2C98E'), roofG = M('#6E5A4E');
    const mesh = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; return m; };
    function model(kind) {
      const g = new THREE.Group();
      if (kind === 'hill' || kind === 'mound') {
        g.add(mesh(new THREE.CylinderGeometry(0.62, 1, 0.34, 14), grass, 0, 0.17, 0));
        if (kind === 'hill') {
          g.add(mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.22, 18, 1, true), wood, 0, 0.45, 0));
          g.add(mesh(new THREE.BoxGeometry(0.3, 0.2, 0.24), wood, -0.1, 0.44, 0.05));
          g.add(mesh(new THREE.ConeGeometry(0.24, 0.2, 4).rotateY(0.785), roofG, -0.1, 0.64, 0.05));
          g.add(mesh(new THREE.BoxGeometry(0.12, 0.36, 0.12), wood, 0.4, 0.52, -0.3));
        }
      } else if (kind === 'castle') {
        [[0, -0.5, 1, 0.12], [0, 0.5, 1, 0.12], [-0.5, 0, 0.12, 1], [0.5, 0, 0.12, 1]].forEach(([x, z, w, d]) => g.add(mesh(new THREE.BoxGeometry(w, 0.36, d), stone, x, 0.18, z)));
        g.add(mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.9, 10), stone, -0.5, 0.45, -0.5));
        g.add(mesh(new THREE.ConeGeometry(0.26, 0.4, 10), red, -0.5, 1.1, -0.5));
        g.add(mesh(new THREE.BoxGeometry(0.46, 0.62, 0.4), stone, 0.12, 0.31, 0.08));
        g.add(mesh(new THREE.ConeGeometry(0.4, 0.34, 4).rotateY(0.785), red, 0.12, 0.79, 0.08));
        g.add(mesh(new THREE.CylinderGeometry(0.14, 0.15, 0.6, 8), stone, 0.5, 0.3, 0.5));
      } else if (kind === 'ruin') {
        [[0, -0.5, 1, 0.12, 0.22], [-0.5, 0, 0.12, 1, 0.14], [0.5, 0.15, 0.12, 0.6, 0.1], [-0.15, 0.5, 0.5, 0.12, 0.08]].forEach(([x, z, w, d, h]) => g.add(mesh(new THREE.BoxGeometry(w, h, d), dark, x, h / 2, z)));
        g.add(mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.5, 10, 1, true), dark, -0.5, 0.25, -0.5));
      } else if (kind === 'palace') {
        g.add(mesh(new THREE.BoxGeometry(1.5, 0.36, 0.4), yellow, 0, 0.18, -0.3));
        g.add(mesh(new THREE.BoxGeometry(0.36, 0.34, 0.9), yellow, -0.6, 0.17, 0.25));
        g.add(mesh(new THREE.BoxGeometry(0.36, 0.34, 0.9), yellow, 0.6, 0.17, 0.25));
        g.add(mesh(new THREE.BoxGeometry(1.56, 0.12, 0.46), roofG, 0, 0.42, -0.3));
        g.add(mesh(new THREE.BoxGeometry(0.42, 0.12, 0.96), roofG, -0.6, 0.4, 0.25));
        g.add(mesh(new THREE.BoxGeometry(0.42, 0.12, 0.96), roofG, 0.6, 0.4, 0.25));
      }
      g.scale.setScalar(0.0001);
      // Blender modeļi aizstāj procedurālos, kad tie ir ielādēti
      if (typeof Models !== 'undefined') Models.whenReady(() => {
        const mm = Models.stat('decor_' + kind); if (!mm) return;
        g.children.slice().forEach(c => { g.remove(c); if (c.geometry) c.geometry.dispose(); });
        g.add(mm);
      });
      return g;
    }
    FORTS.forEach(([lon, lat, kind, from, to]) => {
      let [x, z] = proj(lon, lat); x += 0.05; z += 0.035;   // nedaudz blakus notikuma staram
      const s = sampleGrid(x, z) || { y: elev(lon, lat) };
      const root = new THREE.Group(); root.position.set(x, s.y - 0.003, z); root.rotation.y = h12(x * 99, z * 99) * 6.28;
      const parts = { intact: model(kind), ruin: model(kind === 'hill' ? 'mound' : kind === 'palace' ? 'palace' : 'ruin') };
      root.add(parts.intact, parts.ruin); decor.add(root);
      const size = kind === 'palace' ? 0.05 : kind === 'hill' ? 0.045 : 0.04;
      const f = { state: 'none', set(y) {
        const st = y < from ? 'none' : y < to ? 'intact' : 'ruin';
        if (st === f.state) return;
        const prev = parts[f.state], next = parts[st];
        if (prev) gsap.to(prev.scale, { x: 0.0001, y: 0.0001, z: 0.0001, duration: reduced ? 0 : 0.45, ease: 'power2.in', overwrite: true });
        if (next) gsap.to(next.scale, { x: size, y: size, z: size, duration: reduced ? 0 : 0.9, delay: reduced ? 0 : 0.3, ease: 'back.out(1.8)', overwrite: true });
        f.state = st;
      } };
      forts.push(f);
    });
  }
  function buildRails() {
    const mat = new THREE.MeshStandardMaterial({ color: lin('#5B4E44'), roughness: 0.7 });
    RAILS.forEach(([year, line]) => {
      const pts = line.map(([lon, lat]) => { const [x, z] = proj(lon, lat); return new THREE.Vector3(x, 0, z); });
      const samples = new THREE.CatmullRomCurve3(pts).getSpacedPoints(120).map(p => { const s = sampleGrid(p.x, p.z); p.y = (s ? s.y : elev(...unproj(p.x, p.z))) + 0.006; return p; });
      const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(samples), 240, 0.0032, 4, false);
      const m = new THREE.Mesh(geo, mat); m.renderOrder = 2; decor.add(m);
      const total = geo.index.count, st = { p: 0, on: false };
      geo.setDrawRange(0, 0);
      rails.push({ set(y) {
        const on = y >= year; if (on === st.on) return; st.on = on;
        gsap.to(st, { p: on ? 1 : 0, duration: reduced ? 0 : on ? 1.6 : 0.6, ease: 'power2.inOut', overwrite: true,
          onUpdate: () => geo.setDrawRange(0, Math.floor(st.p * total / 24) * 24) });
      } });
    });
  }

  // autoceļi: lente, kas guļ uz reljefa; vispirms grants (brūngani), no 1960. gadiem asfalts ar malu un vidus līnijām
  const roads = [];
  function roadTexture() {
    const c = document.createElement('canvas'); c.width = 16; c.height = 32;
    const g = c.getContext('2d');
    g.fillStyle = '#8E8D89'; g.fillRect(0, 0, 16, 32);
    g.fillStyle = '#ECE8DC'; g.fillRect(0, 0, 2, 32); g.fillRect(14, 0, 2, 32);
    g.fillStyle = '#F7F4EA'; g.fillRect(7, 0, 2, 15);
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding; tex.wrapT = THREE.RepeatWrapping; tex.anisotropy = 4;
    return tex;
  }
  function buildRoads() {
    const tex = roadTexture(), GRAVEL = lin('#C9B48C'), WHITE = new THREE.Color(1, 1, 1);
    ROADS.forEach(([, year, major, line]) => {
      const pts = line.map(([lon, lat]) => { const [x, z] = proj(lon, lat); return new THREE.Vector3(x, 0, z); });
      const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
      const P = curve.getSpacedPoints(Math.max(8, Math.ceil(curve.getLength() / 0.01))).filter(p => inside(...unproj(p.x, p.z)));
      if (P.length < 2) return;
      const w = major ? 0.0034 : 0.0024, pos = [], uv = [], idx = [];
      let v = 0;
      P.forEach((p, i) => {
        const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)];
        let dx = b.x - a.x, dz = b.z - a.z; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
        for (const s of [-1, 1]) {
          const x = p.x - dz * w * s, z = p.z + dx * w * s, g = sampleGrid(x, z);
          pos.push(x, (g ? g.y : elev(...unproj(x, z))) + 0.0035, z); uv.push(s < 0 ? 0 : 1, v);
        }
        if (i) { const k = (i - 1) * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
        if (i < P.length - 1) v += p.distanceTo(P[i + 1]) / (w * 7);
      });
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.setIndex(idx); geo.computeVertexNormals();
      const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
      const m = new THREE.Mesh(geo, mat); m.renderOrder = 2; m.receiveShadow = true; decor.add(m);
      const total = idx.length, st = { p: 0, on: false };
      geo.setDrawRange(0, 0);
      roads.push({ set(y) {
        mat.color.copy(GRAVEL).lerp(WHITE, smooth(1955, 1972, y));
        const on = y >= year; if (on === st.on) return; st.on = on;
        gsap.to(st, { p: on ? 1 : 0, duration: reduced ? 0 : on ? 1.8 : 0.6, ease: 'power2.inOut', overwrite: true,
          onUpdate: () => geo.setDrawRange(0, Math.floor(st.p * total / 6) * 6) });
      } });
    });
  }

  /* ---------- Laiks: karte mainās līdz ar gadu ---------- */
  const time = { y: 2026 };
  let yearCb = null, yearShown = null;
  const ERA_YEARS = [1000, 1450, 1800, 1930, 1975, 2026];
  const CITY_KEYS = CITIES.map(cityKeys);
  const thrFor = cover => SCORES[Math.max(0, Math.min(SCORES.length - 1, Math.floor((1 - cover) * SCORES.length)))];
  function applyYear() {
    const y = time.y;
    U.uThr.value = thrFor(keyAt(COVER_KEYS, y));
    const w = keyAt(FIELD_KEYS, y); U.uWa.value.set(w[0], w[1], w[2], w[3]); U.uWb.value = w[4];
    U.uSoviet.value = smooth(1950, 1975, y);
    CITIES.forEach((c, i) => {
      const r = c[2] * keyAt(CITY_KEYS[i], y), old = (c[4] === 'med' || c[4] === 'riga') && y >= c[3];
      U.uCity.value[i].set(CITY_XZ[i][0], CITY_XZ[i][1], r, old ? Math.min(r, c[2] * (c[4] === 'riga' ? 0.16 : 0.3)) : 0);
    });
    if (decor && decor.visible) { forts.forEach(f => f.set(y)); rails.forEach(r => r.set(y)); roads.forEach(r => r.set(y)); }
    updateMinis(y);
    const yr = Math.round(y);
    if (yearCb && yr !== yearShown) { yearShown = yr; yearCb(yr); }
  }
  function setYear(y, dur = 2.8) {
    y = Math.max(-3000, Math.round(y));
    if (reduced || !dur) { gsap.killTweensOf(time); time.y = y; applyYear(); return; }
    gsap.to(time, { y, duration: dur, ease: 'power2.inOut', overwrite: true, onUpdate: applyYear });
  }

  function buildRivers() {
    RIVERS.forEach(([, w, line]) => {
      const pts = line.map(([lon, lat]) => { const [x, z] = proj(lon, lat); return new THREE.Vector3(x, 0, z); });
      const curve = new THREE.CatmullRomCurve3(pts);
      const samples = curve.getSpacedPoints(160).filter(p => inside(...unproj(p.x, p.z))).map(p => { const s = sampleGrid(p.x, p.z); p.y = (s ? s.y : elev(...unproj(p.x, p.z))) + 0.008; return p; });
      const mesh = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(samples), 320, w, 6, false),
        new THREE.MeshBasicMaterial({ color: lin(COL.river), transparent: true, opacity: reduced ? 1 : 0 }));
      mesh.renderOrder = 2;
      rivers.push(mesh); scene.add(mesh);
    });
  }

  function buildPins() {
    const glow = radialTexture([[0, 'rgba(212,35,64,0.95)'], [0.25, 'rgba(212,35,64,0.45)'], [1, 'rgba(212,35,64,0)']], 128);
    // tuvus notikumus (piem., Rīgā) izkārto spirālē, lai tie nepārklājas
    const placed = [];
    eventsSorted().forEach(e => {
      const [x, z] = proj(e.lng, e.lat);
      let cluster = placed.find(p => Math.hypot(p.cx - x, p.cz - z) < 0.14);
      if (!cluster) { cluster = { cx: x, cz: z, n: 0, slot: 0 }; placed.push(cluster); }
      const k = cluster.n++;
      // nākamā brīvā vieta spirālē, kas ir uz sauszemes (nevis jūrā vai ezerā)
      const onLand = (sx, sz) => { const c = sampleGrid(sx, sz); return c && c.lake < 0.3; };
      let px = x, pz = z;
      for (let tries = 0; tries < 60; tries++) {
        const s = cluster.slot++, a = s * 2.39996, r = 0.07 * Math.sqrt(s);
        px = cluster.cx + Math.cos(a) * r; pz = cluster.cz + Math.sin(a) * r;
        if (s === 0 || onLand(px, pz)) break;
      }
      const [lon, lat] = unproj(px, pz);
      const base = elev(lon, lat);
      const h = 0.36 + (k % 4) * 0.05;

      const group = new THREE.Group(); group.position.set(px, base, pz);
      const beamMat = new THREE.MeshBasicMaterial({ color: lin(COL.carmine), transparent: true, toneMapped: false });
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 1, 8).translate(0, 0.5, 0), beamMat);
      const headMat = new THREE.MeshBasicMaterial({ color: lin(COL.carmine), toneMapped: false });
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.022, 16, 12), headMat);
      const haloMat = new THREE.SpriteMaterial({ map: glow, transparent: true, depthWrite: false, opacity: 0.9, toneMapped: false });
      const halo = new THREE.Sprite(haloMat); halo.scale.set(0.1, 0.1, 1);
      const ringMat = new THREE.MeshBasicMaterial({ color: lin(COL.white), transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false, toneMapped: false });
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.026, 0.036, 40), ringMat);
      ring.rotation.x = -Math.PI / 2; ring.position.y = 0.004;
      // neredzama, platāka "trāpīšanas" zona, lai uz stara ir viegli uzklikšķināt
      const hit = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 1, 6).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ visible: false }));
      hit.userData.id = e.id;
      group.add(beam, head, halo, ring, hit);
      group.traverse(o => { o.renderOrder = 4; });
      scene.add(group);
      const pin = { e, group, beam, head, halo, ring, hit, h, mats: [beamMat, headMat, haloMat, ringMat],
        state: { grow: reduced ? 1 : 0, lit: 1, hover: 0, sel: 0 }, top: new THREE.Vector3() };
      hit.userData.pin = pin;
      pins.push(pin);
    });
  }

  function buildLabels() {
    PLACES.forEach(p => {
      const el = document.createElement('span');
      el.className = 'map-label map-label--' + p.kind;
      labelsEl.appendChild(el);
      const [x, z] = proj(p.lon, p.lat);
      const y = p.kind === 'city' || p.kind === 'town' ? elev(p.lon, p.lat) + 0.02 : 0;
      labels.push({ p, el, v: new THREE.Vector3(x, y, z) });
      // pilsētas nosaukums atver pirmo notikumu šajā pilsētā
      if (p.kind === 'city' || p.kind === 'town') {
        const near = eventsSorted().filter(e => Math.hypot((e.lng - p.lon) * COS, e.lat - p.lat) < 0.05);
        if (near.length) {
          el.classList.add('is-link');
          el.addEventListener('click', () => { if (pickCb) pickCb(near[0].id); });
        }
      }
    });
    relabel();
  }
  /* Viļņi no stara: plāni, mīksti apļi, kas kā projekcija slīd pāri zemei un kokiem (depthTest: false).
     pulse – nepārtraukti viļņi pie izvēlētā notikuma; shock – viens vilnis, kad kamera pielido. */
  const WAVE_VS = `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
  const WAVE_FS = `
    uniform float uTime, uProg, uOpacity, uLoop, uWidth; uniform vec3 uColor; varying vec2 vUv;
    float ring(float r, float rad, float w) { return smoothstep(w, 0.0, abs(r - rad)); }
    void main() {
      float r = length(vUv - 0.5) * 2.0, a = 0.0;
      if (uLoop > 0.5) {
        for (int i = 0; i < 3; i++) {
          float k = fract(uTime * 0.32 + float(i) / 3.0);
          float rad = 1.0 - (1.0 - k) * (1.0 - k);          // lēni palēninās
          float fade = sin(3.14159 * k); fade *= fade;        // mīksti parādās un izzūd
          a += ring(r, rad * 0.96, uWidth * (0.7 + 0.6 * k)) * fade;
        }
      } else {
        float k = uProg, rad = 1.0 - pow(1.0 - k, 3.0);
        float fade = smoothstep(0.0, 0.06, k) * (1.0 - k) * (1.0 - k);
        a = ring(r, rad * 0.96, uWidth) * fade + ring(r, rad * 0.8, uWidth * 0.7) * fade * 0.45;
      }
      a *= smoothstep(1.0, 0.92, r);
      if (a < 0.003) discard;
      gl_FragColor = vec4(uColor, a * uOpacity);
    }`;
  function waveMesh(color, size, loop, width) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(size * 2, size * 2).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uProg: { value: 0 }, uOpacity: { value: 0 }, uLoop: { value: loop ? 1 : 0 }, uWidth: { value: width }, uColor: { value: lin(color) } },
      vertexShader: WAVE_VS, fragmentShader: WAVE_FS, transparent: true, depthWrite: false, depthTest: false, toneMapped: false }));
    m.renderOrder = 8; m.visible = false; m.frustumCulled = false; scene.add(m);
    return m;
  }
  let pulse = null;
  function buildShock() {
    pulse = waveMesh(COL.white, 0.17, true, 0.022);
    shocks.push(waveMesh(COL.white, 0.36, false, 0.012));
  }
  function shockwave(g) {
    if (reduced) return;
    const m = shocks[0], u = m.material.uniforms;
    m.visible = true; m.position.set(g.x, g.y + 0.006, g.z); u.uOpacity.value = 0.95;
    gsap.fromTo(u.uProg, { value: 0 }, { value: 1, duration: 2.4, ease: 'none', overwrite: true, onComplete: () => { m.visible = false; } });
  }
  // pulsējošie viļņi pie izvēlētā stara (katrā kadrā)
  function updatePulse(t) {
    if (!pulse) return;
    let best = null; pins.forEach(p => { if (p.state.sel > 0.01 && (!best || p.state.sel > best.state.sel)) best = p; });
    pulse.visible = !!best && !reduced;
    if (!pulse.visible) return;
    const u = pulse.material.uniforms;
    pulse.position.set(best.group.position.x, best.group.position.y + 0.006, best.group.position.z);
    u.uTime.value = t; u.uOpacity.value = 0.85 * best.state.sel * best.state.grow;
  }
  function relabel() { labels.forEach(l => { l.el.textContent = tx(l.p); }); relabelLife(); }

  /* ---------- Kameras skati ---------- */
  function sph(target, radius, phiDeg, thetaDeg) {
    const phi = phiDeg * Math.PI / 180, th = thetaDeg * Math.PI / 180;
    return { tx: target[0], ty: target[1], tz: target[2],
      px: target[0] + radius * Math.sin(phi) * Math.sin(th), py: target[1] + radius * Math.cos(phi), pz: target[2] + radius * Math.sin(phi) * Math.cos(th) };
  }
  function eraCenter(i) {
    const list = EVENTS.filter(e => e.era === i);
    let sx = 0, sz = 0; list.forEach(e => { const [x, z] = proj(e.lng, e.lat); sx += x; sz += z; });
    return [sx / list.length, sz / list.length];
  }
  function eraTarget(i) {
    // pusceļā starp laikmeta notikumiem un Latvijas centru, lai redzama visa valsts
    const [x, z] = eraCenter(i);
    return [x * 0.55 + 0.25 * 0.45, 0.2, z * 0.55 + 0.3 * 0.45];
  }
  const ERA_VIEWS = [[12.5, 46, -18], [12.5, 50, 14], [14, 50, -8], [12.5, 47, 20], [12.5, 44, -22], [12, 42, 8]];
  const wide = () => innerWidth > 900;
  // šauriem (stateniskiem) ekrāniem kamera jāattālina, lai visa Latvija ietilptu
  const fitK = () => Math.max(1, 1.05 / (innerWidth / innerHeight));
  function preset(name, i) {
    if (name === 'hero') return { ...sph([0.2, 0, 0.3], wide() ? 19 : 17 * fitK(), 48, -14), shift: wide() ? 0.2 : 0 };
    if (name === 'overview') return { ...sph([0, 0, 0.25], wide() ? 17 : 16 * fitK(), 42, 0), shift: wide() ? 0.16 : 0 };
    if (name === 'era') { const [r, ph, th] = ERA_VIEWS[i]; return { ...sph(eraTarget(i), wide() ? r : r * 1.1 * fitK(), ph, th), shift: wide() ? 0.25 : 0 }; }
  }
  let camTween = null;
  function flyTo(v, dur = 2.4) {
    if (camTween) camTween.kill();
    v = { shiftY: 0, ...v };
    if (reduced) { Object.assign(cam, v); return; }
    camTween = gsap.to(cam, { ...v, duration: dur, ease: 'power3.inOut', overwrite: 'auto' });
  }
  // lēna "elpošana", lai aina nekad nestāv pilnīgi uz vietas
  function breathe(t) { const b = reduced ? 0 : 1; return [Math.sin(t * 0.13) * 0.25 * b, Math.sin(t * 0.17) * 0.12 * b, Math.cos(t * 0.11) * 0.2 * b]; }
  function applyCamera(t) {
    const [bx, by, bz] = breathe(t);
    camera.position.set(cam.px + bx, cam.py + by, cam.pz + bz);
    curLook.set(cam.tx, cam.ty, cam.tz); camera.lookAt(curLook);
  }
  function applyCine(t) {
    tmp2.copy(cine.pos);
    if (cine.landedAt && !reduced) {   // pēc nolaišanās kamera lēni apriņķo notikumu
      const dt = t - cine.landedAt;
      tmp2.sub(cine.T).applyAxisAngle(UP, dt * 0.035 * Math.min(1, dt / 4)).add(cine.T);
    }
    camera.position.copy(tmp2); curLook.copy(cine.look); camera.lookAt(curLook);
  }
  function applyShift() {
    const w = innerWidth, h = innerHeight;
    camera.setViewOffset(w, h, -cam.shift * w, cam.shiftY * h, w, h);
  }

  /* ---------- Notikuma animācija blakus staram (fx.js) ---------- */
  let fx = null, fxLast = 0;
  const hiddenForts = [];
  /* ---------- Apmeklēto notikumu miniatūras ----------
     Kad notikums ir apskatīts, tā vietā kartē paliek maza zīme, kas laika gaitā maina zemi:
     karš atstāj izdegušu zemi, kas ~30 gados atkal apzaļo; pilsēta pamazām aug; kultūras notikumā izaug ozols;
     represiju vietā paliek piemiņas akmens un izaug bērzi; valsts notikumā – piemiņas zīme ar karogu.
     Redzama tikai tad, ja kartes gads ≥ notikuma gads. Saglabājas pārlūkā (localStorage). */
  const MINI_KEY = 'lvk-minis', MINI_S = 1.5;   // MINI_S – miniatūru izmērs
  const minis = [];
  let miniRoot = null, fxSpot = null, MINI_TEX = null, MINI_DOT = null;
  const dotTex = () => MINI_DOT || (MINI_DOT = radialTexture([[0, 'rgba(255,255,255,1)'], [0.35, 'rgba(255,255,255,.6)'], [1, 'rgba(255,255,255,0)']], 64));
  const mlin = h => new THREE.Color(h).convertSRGBToLinear();
  const clamp01 = v => Math.max(0, Math.min(1, v));
  function miniTex() {
    if (MINI_TEX) return MINI_TEX;
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.55, 'rgba(255,255,255,0.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    // nelīdzena mala, lai plankums neizskatītos pēc apļa
    g.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2 + Math.random() * 0.2, r = 50 + Math.random() * 12; g.beginPath(); g.arc(64 + Math.cos(a) * r, 64 + Math.sin(a) * r, 6 + Math.random() * 8, 0, Math.PI * 2); g.fill(); }
    return (MINI_TEX = new THREE.CanvasTexture(c));
  }
  const MM = hex => new THREE.MeshStandardMaterial({ color: mlin(hex), roughness: 0.85, flatShading: true });
  function mm(geo, mat, parent, x = 0, y = 0, z = 0) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m; }
  const MINI_KIND = { war: 'scorch', city: 'town', state: 'mark', culture: 'oak', repress: 'stone' };
  function miniTree(parent, x, z, birch) {
    const t = new THREE.Group(); t.position.set(x, 0, z); parent.add(t);
    mm(new THREE.CylinderGeometry(0.0016, 0.0024, 0.02, 5), MM(birch ? '#E8E4DA' : '#5A4632'), t, 0, 0.01, 0);
    mm(birch ? new THREE.ConeGeometry(0.009, 0.022, 6) : new THREE.IcosahedronGeometry(0.012, 0), MM(birch ? '#6E9A3E' : '#3F6E2E'), t, 0, birch ? 0.027 : 0.026, 0);
    return t;
  }
  function makeMini(e, x, z) {
    const s = sampleGrid(x, z), y = (s ? s.y : elev()) + 0.002;
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = hash(x, z) * Math.PI * 2; g.scale.setScalar(MINI_S);
    const kind = MINI_KIND[e.cat] || 'mark';
    const patchMat = new THREE.MeshStandardMaterial({ map: miniTex(), color: mlin('#5E8A3A'), transparent: true, depthWrite: false, roughness: 1,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const patch = new THREE.Mesh(new THREE.CircleGeometry(0.07, 24).rotateX(-Math.PI / 2), patchMat);
    patch.position.y = 0.001; patch.renderOrder = 2; patch.receiveShadow = true; g.add(patch);
    const m = { e, x, z, g, patch, kind, parts: {} };
    const P = m.parts;
    if (kind === 'scorch') {
      // izdedzis koks → jauni koki
      P.stumps = [[-0.02, 0.01], [0.018, -0.012], [0.004, 0.024]].map(([a, b]) => mm(new THREE.CylinderGeometry(0.0022, 0.003, 0.016, 5), MM('#2A2420'), g, a, 0.008, b));
      P.young = [[-0.024, -0.016], [0.022, 0.014], [0, -0.03], [-0.006, 0.03]].map(([a, b]) => miniTree(g, a, b, false));
      P.ball = mm(new THREE.SphereGeometry(0.006, 6, 5), MM('#3A3A3C'), g, 0.03, 0.006, -0.026);
    } else if (kind === 'town') {
      P.houses = [[0, 0, 0], [0.024, 0.006, 0.4], [-0.02, 0.016, -0.3], [0.008, -0.026, 0.2], [-0.026, -0.016, 0.7], [0.03, -0.02, -0.5]].map(([a, b, r], i) => {
        const h = new THREE.Group(); h.position.set(a, 0, b); h.rotation.y = r; g.add(h);
        mm(new THREE.BoxGeometry(0.014, 0.011, 0.012), MM(i % 2 ? '#E8DFC8' : '#D9CBB0'), h, 0, 0.0055, 0);
        mm(new THREE.ConeGeometry(0.0115, 0.009, 4).rotateY(Math.PI / 4), MM(i % 3 ? '#A4533A' : '#7A4A3A'), h, 0, 0.0155, 0);
        return h;
      });
      P.tower = mm(new THREE.CylinderGeometry(0.004, 0.005, 0.03, 6), MM('#CFC3A8'), g, -0.004, 0.015, 0.006);
      mm(new THREE.ConeGeometry(0.006, 0.014, 6), MM('#4E6E5A'), P.tower, 0, 0.022, 0);
    } else if (kind === 'oak') {
      P.oak = new THREE.Group(); g.add(P.oak);
      mm(new THREE.CylinderGeometry(0.003, 0.0045, 0.03, 6), MM('#5A4632'), P.oak, 0, 0.015, 0);
      [[0, 0.04, 0, 0.02], [0.012, 0.034, 0.006, 0.014], [-0.012, 0.035, -0.004, 0.015], [0, 0.05, -0.006, 0.013]].forEach(([a, b, c, r]) =>
        mm(new THREE.IcosahedronGeometry(r, 0), MM('#356A2C'), P.oak, a, b, c));
      P.flowers = []; for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.03 + (i % 3) * 0.009;
        P.flowers.push(mm(new THREE.SphereGeometry(0.0025, 4, 3), MM(i % 2 ? '#F2D04A' : '#FFFFFF'), g, Math.cos(a) * r, 0.003, Math.sin(a) * r)); }
    } else if (kind === 'stone') {
      P.stone = mm(new THREE.BoxGeometry(0.018, 0.016, 0.008), MM('#6E6E6A'), g, 0, 0.008, 0);
      P.birches = [[-0.026, -0.012], [0.024, -0.016], [-0.012, -0.03], [0.012, -0.03], [0.03, 0.01]].map(([a, b]) => miniTree(g, a, b, true));
      P.flame = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex(), color: mlin('#FFC870'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
      P.flame.position.set(0.012, 0.006, 0.012); P.flame.scale.setScalar(0.014); g.add(P.flame);
    } else {
      P.mark = mm(new THREE.CylinderGeometry(0.0035, 0.006, 0.024, 4), MM('#BDB6A6'), g, 0, 0.012, 0);
      const pole = mm(new THREE.CylinderGeometry(0.0007, 0.0007, 0.05, 4), MM('#E8E6E0'), g, 0.012, 0.025, 0);
      const c = document.createElement('canvas'); c.width = 20; c.height = 10; const cg = c.getContext('2d');
      cg.fillStyle = '#9E3039'; cg.fillRect(0, 0, 20, 10); cg.fillStyle = '#fff'; cg.fillRect(0, 4, 20, 2);
      const tex = new THREE.CanvasTexture(c); tex.encoding = THREE.sRGBEncoding;
      P.flag = mm(new THREE.PlaneGeometry(0.018, 0.009).translate(0.009, 0, 0), new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: 0.9 }), pole, 0, 0.02, 0);
      // valsts notikumiem citu valstu laikā (piem., 1795, 1629) karogs nav latviešu
      if (e.year < 1918 && !['valka-1917', 'rezekne-1917'].includes(e.id) || e.id === 'okupacija-1940' || e.id === 'apversums-1934') P.flag.visible = false;
    }
    miniRoot.add(g);
    return m;
  }
  // zemes plankuma krāsa un detaļas pēc tā, cik gadu pagājis kopš notikuma
  const C = {};
  ['#2B2621', '#6E5A3C', '#5E8A3A', '#B9AE96', '#8C8C86', '#6E9A4A', '#A8B07A'].forEach(h => { C[h] = mlin(h); });
  const tmpC = new THREE.Color();
  function lerpCol(a, b, k) { return tmpC.copy(C[a]).lerp(C[b], clamp01(k)); }
  function setMini(m, y) {
    const age = y - m.e.year, P = m.parts, pm = m.patch.material;
    m.g.visible = age >= 0 && !m.hidden;
    if (!m.g.visible) return;
    if (m.kind === 'scorch') {
      pm.color.copy(age < 8 ? lerpCol('#2B2621', '#6E5A3C', age / 8) : lerpCol('#6E5A3C', '#5E8A3A', (age - 8) / 22));
      pm.opacity = 0.95 * (1 - clamp01((age - 25) / 15));
      P.stumps.forEach(s => { s.visible = age < 18; });
      P.young.forEach((t, i) => { const k = clamp01((age - 10 - i * 2) / 20); t.visible = k > 0; t.scale.setScalar(0.3 + 0.9 * k); });
      P.ball.visible = age < 60;
    } else if (m.kind === 'town') {
      pm.color.copy(lerpCol('#A8B07A', '#B9AE96', age / 60)); pm.opacity = 0.85;
      m.patch.scale.setScalar(0.55 + 0.45 * clamp01(age / 150));
      P.houses.forEach((h, i) => { h.visible = age >= [0, 15, 40, 80, 130, 200][i]; });
    } else if (m.kind === 'oak') {
      const k = clamp01(age / 150);
      P.oak.scale.setScalar(0.25 + 0.85 * Math.sqrt(k));
      pm.color.copy(lerpCol('#6E9A4A', '#5E8A3A', k)); pm.opacity = 0.8;
      P.flowers.forEach((f, i) => { f.visible = age >= i * 3; });
    } else if (m.kind === 'stone') {
      pm.color.copy(age < 10 ? lerpCol('#8C8C86', '#6E5A3C', age / 10) : lerpCol('#6E5A3C', '#6E9A4A', (age - 10) / 30));
      pm.opacity = 0.85 * (1 - clamp01((age - 50) / 40)) + 0.15;
      P.birches.forEach((t, i) => { const k = clamp01((age - 5 - i * 3) / 35); t.visible = k > 0; t.scale.setScalar(0.3 + 0.9 * k); });
      P.stone.visible = true; P.flame.visible = Math.round(y) >= 1988;   // piemiņas svecītes – kopš Atmodas
    } else {
      pm.color.copy(C['#A8B07A']); pm.opacity = 0.7;
    }
  }
  function updateMinis(y) {
    if (!miniRoot) return;
    miniRoot.visible = !!(decor && decor.visible);
    minis.forEach(m => setMini(m, y));
  }
  function saveMinis() {
    try { localStorage.setItem(MINI_KEY, JSON.stringify(minis.map(m => [m.e.id, +m.x.toFixed(4), +m.z.toFixed(4)]))); } catch (err) { /* privātais režīms */ }
  }
  function addMini(e, x, z, grow) {
    if (minis.some(m => m.e.id === e.id)) return;
    const land = c => c && c.lake < 0.3;
    if (!land(sampleGrid(x, z))) {
      // kuģu ainas notiek uz ūdens – zīmi liek blakus staram uz sauszemes
      const p = pins.find(q => q.e.id === e.id); if (!p) return;
      const o = [[0.07, 0.05], [-0.07, 0.05], [0.07, -0.05], [-0.07, -0.05]].find(([a, b]) => land(sampleGrid(p.group.position.x + a, p.group.position.z + b)));
      if (!o) return;
      x = p.group.position.x + o[0]; z = p.group.position.z + o[1];
    }
    const m = makeMini(e, x, z);
    minis.push(m); setMini(m, time.y);
    if (grow && !reduced) { m.g.scale.setScalar(0.001); gsap.to(m.g.scale, { x: MINI_S, y: MINI_S, z: MINI_S, duration: 0.8, delay: 0.3, ease: 'back.out(2)' }); }
  }
  function buildMinis() {
    miniRoot = new THREE.Group(); miniRoot.visible = false; scene.add(miniRoot);
    let saved = [];
    try { saved = JSON.parse(localStorage.getItem(MINI_KEY) || '[]'); } catch (err) { saved = []; }
    saved.forEach(([id, x, z]) => { const e = EVENTS.find(v => v.id === id); if (e) addMini(e, x, z, false); });
  }
  function clearMinis() {
    minis.splice(0).forEach(m => { miniRoot.remove(m.g); m.g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material && o.material.map !== MINI_TEX && o.material.map !== dotTex()) { if (o.material.map) o.material.map.dispose(); } if (o.material) o.material.dispose(); }); });
    saveMinis();
  }
  function hideMinisNear(x, z, r) { minis.forEach(m => { m.hidden = Math.hypot(m.x - x, m.z - z) < r; setMini(m, time.y); }); }

  function clearFx() {
    U.uHole.value.z = -1;
    if (fxSpot) { const sp = fxSpot; fxSpot = null; addMini(sp.e, sp.x, sp.z, true); saveMinis(); }
    if (minis.length) hideMinisNear(0, 0, -1);
    pins.forEach(q => { if (q.state.grow < 1 && U.uGrow.value > 0.5) gsap.to(q.state, { grow: 1, duration: 0.6, ease: 'back.out(1.6)', overwrite: 'auto' }); });
    hiddenForts.splice(0).forEach(o => { o.visible = true; });
    if (!fx) return;
    const old = fx; fx = null;
    gsap.to(old.group.scale, { x: 0.0001, y: 0.0001, z: 0.0001, duration: reduced ? 0 : 0.4, ease: 'power2.in', onComplete: () => old.dispose() });
    old.dying = true; fxDying.push(old);
  }
  const fxDying = [];
  function spawnFx(p) {
    clearFx();
    if (reduced || typeof FX === 'undefined') return;
    // vieta: pa kreisi no stara (skatoties no kameras), uz reljefa
    camera.updateMatrixWorld();
    const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0).setY(0).normalize();
    const back = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 2).setY(0).normalize().negate();
    const g = p.group.position, type = FX.typeFor(p.e), wet = FX.isWet(type);
    // vispirms pa kreisi no stara; ja tur ir jūra (vai sauszeme kuģim), mēģina citas puses
    const land = (x, z) => { const c = sampleGrid(x, z); return c && c.lake < 0.3 ? c : null; };
    const ok = (x, z) => wet ? !land(x, z) && !land(x + 0.12, z) && !land(x - 0.12, z) && !land(x, z + 0.12) && !land(x, z - 0.12)
      : land(x, z) && land(x + 0.12, z) && land(x - 0.12, z) && land(x, z + 0.12) && land(x, z - 0.12);
    const dirs = [[-1, 0], [-0.7, 0.7], [0, 1], [0.7, 0.7], [1, 0], [-0.7, -0.7], [0.7, -0.7]];
    let x = g.x - right.x * 0.25, z = g.z - right.z * 0.25;
    for (const dist of [0.25, 0.36]) {
      const d = dirs.find(([a, b]) => ok(g.x + (right.x * a + back.x * b) * dist, g.z + (right.z * a + back.z * b) * dist));
      if (d) { x = g.x + (right.x * d[0] + back.x * d[1]) * dist; z = g.z + (right.z * d[0] + back.z * d[1]) * dist; break; }
    }
    const s = sampleGrid(x, z), y = s ? s.y : wet ? -0.012 : g.y;
    fx = FX.create(type, p.e);
    const size = 0.2;
    fx.group.position.set(x, y + 0.004, z);
    fx.group.rotation.y = Math.atan2(camera.position.x - x, camera.position.z - z);
    fx.group.scale.setScalar(0.0001);
    fx.group.traverse(o => { o.renderOrder = Math.max(o.renderOrder, 3); });
    scene.add(fx.group);
    gsap.to(fx.group.scale, { x: size, y: size, z: size, duration: 0.7, ease: 'back.out(1.7)' });
    U.uHole.value.set(x, z, 0.17);
    fxSpot = { e: p.e, x, z };
    hideMinisNear(x, z, 0.26);
    // citi stari, kas stāvētu animācijas vidū, uz laiku paslēpjas
    pins.forEach(q => { if (q !== p && Math.hypot(q.group.position.x - x, q.group.position.z - z) < 0.26) gsap.to(q.state, { grow: 0, duration: 0.5, ease: 'power2.in', overwrite: 'auto' }); });
    if (decor) decor.children.forEach(o => { if (o.visible && Math.hypot(o.position.x - x, o.position.z - z) < 0.22) { o.visible = false; hiddenForts.push(o); } });
  }

  /* ---------- Kino pārlidojums uz notikumu ---------- */
  function cineFly(id) {
    const p = pins.find(p => p.e.id === id); if (!p) return;
    select(id);
    setYear(p.e.year, 2.6);
    pins.forEach(q => gsap.to(q.state, { lit: q === p ? 1 : 0.3, duration: 0.9, ease: 'power2.out' }));
    gsap.to(focus, { amt: 0, duration: 1 });
    const g = p.group.position, T = new THREE.Vector3(g.x, g.y + 0.1, g.z);
    const startPos = camera.position.clone(), startLook = curLook.clone();
    controls.enabled = false; cine.free = false;
    canvas.classList.add('is-interactive');   // telefonā pirksts uz kartes to groza, nevis ritina lapu
    if (camTween) camTween.kill();
    if (cine.tw) cine.tw.kill();
    clearFx();
    cine.on = true; cine.id = id; cine.landedAt = 0; cine.T.copy(T);
    const narrow = !wide();
    const s0 = new THREE.Spherical().setFromVector3(startPos.clone().sub(T));
    const r1 = narrow ? 3.6 : 2.7, phi1 = 0.98, th1 = s0.theta + 0.6;
    const hop = startLook.distanceTo(T), lift = Math.min(0.9, hop / 3);
    // notikums ekrānā pa kreisi (teksts labajā pusē) vai augšā (mobilajā)
    gsap.to(cam, { shift: narrow ? 0 : -0.17, shiftY: narrow ? 0.21 : 0, duration: 2.2, ease: 'power2.inOut', overwrite: 'auto' });
    gsap.to(pool.position, { x: g.x, z: g.z, duration: 2, ease: 'power3.inOut' });
    gsap.to(pool.scale, { x: 1.6, y: 1.6, duration: 2, ease: 'power3.inOut' });
    gsap.to(pool.material, { opacity: 1, duration: 1.4 });
    const o = { u: 0 }, sp = new THREE.Spherical();
    const upd = () => {
      const u = o.u, ul = 1 - Math.pow(1 - Math.min(1, u * 1.35), 3);   // skatiens apsteidz kameru
      cine.look.lerpVectors(startLook, T, ul);
      sp.set(THREE.MathUtils.lerp(s0.radius, r1, u) * (1 + lift * Math.sin(Math.PI * u)),
        THREE.MathUtils.lerp(s0.phi, phi1, u), THREE.MathUtils.lerp(s0.theta, th1, u));
      cine.pos.setFromSpherical(sp).add(T);
    };
    const land = () => { cine.landedAt = clock.getElapsedTime(); shockwave(g); spawnFx(p); if (landCb) landCb(id); };
    if (reduced) { o.u = 1; upd(); land(); return; }
    upd();
    cine.tw = gsap.to(o, { u: 1, duration: 2.4 + lift * 0.8, ease: 'power3.inOut', onUpdate: upd, onComplete: land });
  }
  function endCine() {
    if (!cine.on) return;
    if (cine.tw) cine.tw.kill();
    cine.on = false; cine.id = null; cine.free = false;
    controls.enabled = false;
    canvas.classList.toggle('is-interactive', mode === 'explore');
    clearFx();
    select(null);
    if (mode === 'explore') {
      controls.target.copy(curLook);
      const off = camera.position.clone().sub(curLook);
      const to = curLook.clone().add(off.setLength(Math.max(off.length(), 6)));
      controls.enabled = true;
      gsap.to(camera.position, { x: to.x, y: to.y, z: to.z, duration: reduced ? 0 : 1.6, ease: 'power3.inOut' });
      gsap.to(cam, { shift: 0, shiftY: 0, duration: 1.2, overwrite: 'auto' });
    } else {
      // stāsta kamera turpina no tās vietas, kur kino kamera palika
      const [bx, by, bz] = breathe(clock.getElapsedTime());
      Object.assign(cam, { px: camera.position.x - bx, py: camera.position.y - by, pz: camera.position.z - bz, tx: curLook.x, ty: curLook.y, tz: curLook.z });
    }
  }
  function screenOf(id) {
    const p = pins.find(p => p.e.id === id); if (!p) return null;
    tmp.copy(p.top).project(camera);
    return { x: (tmp.x * 0.5 + 0.5) * innerWidth, y: (-tmp.y * 0.5 + 0.5) * innerHeight, vis: tmp.z < 1 };
  }

  /* ---------- Stāvokļi ---------- */
  function setEra(i) {
    pins.forEach(p => { gsap.to(p.state, { lit: i === null || p.e.era === i ? 1 : 0, duration: 1.2, ease: 'power2.out' }); });
    setYear(i === null ? 2026 : ERA_YEARS[i]);
    if (i === null) { gsap.to(focus, { amt: 0, duration: 1.2 }); gsap.to(pool.material, { opacity: 0, duration: 1 }); return; }
    const [x, z] = eraCenter(i), s = i === 2 ? 6 : 4;
    gsap.to(pool.position, { x, z, duration: 1.8, ease: 'power3.inOut' });
    gsap.to(pool.scale, { x: s, y: s, duration: 1.8, ease: 'power3.inOut' });
    gsap.to(pool.material, { opacity: 1, duration: 1.4 });
    gsap.to(focus, { amt: 1, duration: 1.4 });
  }
  function show(name, i) {
    if (name === 'era') setEra(i); else setEra(null);
    flyTo(preset(name, i));
  }
  function select(id) {
    selected = id;
    pins.forEach(p => gsap.to(p.state, { sel: p.e.id === id ? 1 : 0, duration: 0.6 }));
  }
  function highlight(id) { listHover = id; }
  // izgaismo tikai vienu notikumu, pārējos pritumšo
  function solo(id) {
    pins.forEach(p => gsap.to(p.state, { lit: p.e.id === id ? 1 : 0.15, duration: 0.9, ease: 'power2.out' }));
    gsap.to(focus, { amt: 0, duration: 1 }); gsap.to(pool.material, { opacity: 0, duration: 1 });
  }

  /* ---------- Izpētes režīms ---------- */
  function setExplore(on) {
    mode = on ? 'explore' : 'story';
    controls.enabled = on;
    canvas.classList.toggle('is-interactive', on);
    if (on) {
      // turpina no tās vietas, kur kamera ir tagad (bez lēciena)
      if (camTween) camTween.kill();
      if (!cine.on) controls.target.copy(curLook);
      gsap.to(cam, { shift: 0, shiftY: 0, duration: 1, overwrite: 'auto' });
      controls.update();
    } else {
      Object.assign(cam, { px: camera.position.x, py: camera.position.y, pz: camera.position.z, tx: controls.target.x, ty: controls.target.y, tz: controls.target.z });
    }
  }
  // brīvais skats: OrbitControls pārņem jau iesāktu vilkšanu (sintētisks pointerdown tajā pašā vietā)
  function handOff(e) {
    controls.enabled = true;
    canvas.classList.add('is-interactive');
    if (!e) return;
    try {
      canvas.dispatchEvent(new PointerEvent('pointerdown', { pointerId: e.pointerId, pointerType: e.pointerType, isPrimary: true,
        clientX: e.clientX, clientY: e.clientY, button: e.button === -1 ? 0 : e.button, buttons: e.buttons || 1,
        ctrlKey: e.ctrlKey, shiftKey: e.shiftKey, metaKey: e.metaKey, bubbles: true }));
    } catch (err) { /* vecs pārlūks – nākamā vilkšana strādās */ }
  }
  // stāsta laikā (kad notikums atvērts) – var brīvi apskatīt apkārtni
  function freeCine(e) {
    if (!cine.on || cine.free) return;
    if (cine.tw) { cine.tw.kill(); cine.tw = null; if (!cine.landedAt) { cine.landedAt = clock.getElapsedTime(); spawnFx(pins.find(p => p.e.id === cine.id)); } }
    cine.free = true;
    controls.target.copy(curLook);
    controls.update();
    handOff(e);
  }
  // kartes centrs nedrīkst aizbraukt prom no Latvijas
  function clampTarget() {
    const t = controls.target, x = THREE.MathUtils.clamp(t.x, -6, 6.5), z = THREE.MathUtils.clamp(t.z, -3.5, 4), dx = x - t.x, dz = z - t.z;
    if (dx || dz) { t.x = x; t.z = z; camera.position.x += dx; camera.position.z += dz; }
  }
  function zoom(dir) {
    const off = camera.position.clone().sub(controls.target);
    const len = THREE.MathUtils.clamp(off.length() * (dir > 0 ? 0.75 : 1.33), controls.minDistance, controls.maxDistance);
    const to = controls.target.clone().add(off.setLength(len));
    gsap.to(camera.position, { x: to.x, y: to.y, z: to.z, duration: reduced ? 0 : 0.8, ease: 'power2.out' });
  }

  // izpētes režīmā kamera pārlido uz laikmeta skatu vai visu Latviju (name: 'overview' | 'era')
  function glide(name, i) {
    if (mode !== 'explore' || cine.on) return;
    const v = preset(name, i), d = reduced ? 0 : 2.2;
    if (camTween) camTween.kill();
    gsap.to(controls.target, { x: v.tx, y: v.ty, z: v.tz, duration: d, ease: 'power3.inOut', overwrite: 'auto' });
    gsap.to(camera.position, { x: v.px, y: v.py, z: v.pz, duration: d, ease: 'power3.inOut', overwrite: 'auto' });
  }
  // pagriež kameru ap centru tā, lai ziemeļi būtu augšā (attālums un slīpums paliek)
  function north() {
    if (mode !== 'explore' || cine.on) return;
    const T = controls.target, off = camera.position.clone().sub(T), r = Math.hypot(off.x, off.z), y = off.y;
    const o = { a: Math.atan2(off.x, off.z) };
    gsap.to(o, { a: 0, duration: reduced ? 0 : 1.2, ease: 'power3.inOut', overwrite: 'auto',
      onUpdate: () => camera.position.set(T.x + Math.sin(o.a) * r, T.y + y, T.z + Math.cos(o.a) * r) });
  }

  /* ---------- Peles mijiedarbība ---------- */
  function onMove(ev) {
    // kanva vienmēr aizņem visu logu – nav jāmēra tās izmērs (tas piespiestu pārlūku pārrēķināt izkārtojumu)
    mouse.x = (ev.clientX / innerWidth) * 2 - 1;
    mouse.y = -(ev.clientY / innerHeight) * 2 + 1;
  }
  function pickAt() {
    if (mouse.x < -2) return null;
    ray.setFromCamera(mouse, camera);
    const minLit = cine.on ? 0.2 : 0.5;   // atvērta stāsta laikā var pāriet uz jebkuru citu staru
    const hits = ray.intersectObjects(pins.filter(p => p.state.grow > 0.5 && p.state.lit > minLit).map(p => p.hit), false);
    if (!hits.length) return null;
    // ja trāpīti vairāki stari, izvēlas to, kurš (visā garumā līdz galviņai) ir vistuvāk peles starim
    let best = null, bd = 1e9;
    hits.forEach(h => { const p = h.object.userData.pin; const d = ray.ray.distanceSqToSegment(p.group.position, p.top); if (d < bd) { bd = d; best = p.e.id; } });
    return best;
  }

  /* ---------- Kadru cikls ---------- */
  const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3(), cR = lin(COL.carmine), cA = lin(COL.ash), cW = lin(COL.white);
  let shown = null;
  /* ---------- Kadru ātruma sargs ----------
     Kustībai jāpaliek virs 24 kadriem sekundē. Ja vairākas sekundes pēc kārtas ir lēnāk par 30 k/s (rezerve līdz 24),
     kvalitāti samazina pa vienam solim: pikseļu blīvums → ēnu izšķirtspēja → ēnas → stikla lēcas.
     Ja ilgi ir ļoti ātri, mēģina vienu soli atpakaļ; līmeni, kas divreiz bijis par lēnu, vairs neizmēģina. */
  const perf = { lvl: 0, levels: null, t0: 0, n: 0, last: 0, slow: 0, fast: 0, skip: 4, strikes: [], lens: false };
  function perfLevels() {
    const d = renderer.getPixelRatio(), sh = renderer.shadowMap.enabled ? 2048 : 0;
    const all = [
      { dpr: d, shadow: sh }, { dpr: Math.min(d, 1.5), shadow: sh }, { dpr: Math.min(d, 1.25), shadow: sh && 1024 },
      { dpr: Math.min(d, 1), shadow: sh && 1024 }, { dpr: Math.min(d, 1), shadow: 0 },
      { dpr: Math.min(d, 0.85), shadow: 0, lite: true }, { dpr: Math.min(d, 0.7), shadow: 0, lite: true }
    ];
    // tikai soļi, kas tiešām kaut ko maina
    return all.filter((l, i) => !i || l.dpr !== all[i - 1].dpr || l.shadow !== all[i - 1].shadow || l.lite !== all[i - 1].lite);
  }
  function setPerfLevel(i) {
    const L = perf.levels[i]; perf.lvl = i;
    if (renderer.getPixelRatio() !== L.dpr) { renderer.setPixelRatio(L.dpr); resize(); }
    if (renderer.shadowMap.enabled && key) {
      if (L.shadow && key.shadow.mapSize.x !== L.shadow) {
        key.shadow.mapSize.set(L.shadow, L.shadow);
        if (key.shadow.map) { key.shadow.map.dispose(); key.shadow.map = null; }
      }
      if (!!L.shadow !== key.castShadow) {   // ēnu skaits mainās → materiāliem jāpārkompilē šeideri (vienreiz)
        key.castShadow = !!L.shadow;
        scene.traverse(o => { if (o.material) [].concat(o.material).forEach(m => { m.needsUpdate = true; }); });
      }
    }
    const root = document.documentElement;   // lēcas (glass.js) ir dārgas – vieglākajos līmeņos stikls bez tām
    if (L.lite && root.classList.contains('lens')) { perf.lens = true; root.classList.remove('lens'); }
    else if (!L.lite && perf.lens) root.classList.add('lens');
  }
  function govern(now) {
    if (!perf.levels || !now) return;
    const dt = now - perf.last; perf.last = now;
    if (dt > 1000 || document.hidden) { perf.t0 = now; perf.n = 0; return; }   // fona cilne vai pauze – neskaita
    perf.n++;
    if (now - perf.t0 < 1000) return;
    const fps = perf.n * 1000 / (now - perf.t0); perf.t0 = now; perf.n = 0;
    if (perf.skip > 0) { perf.skip--; return; }   // sākumā un pēc katras maiņas nogaida, kamēr kadri nomierinās
    if (fps < 30) {
      perf.fast = 0;
      if (++perf.slow >= 3 && perf.lvl < perf.levels.length - 1) {
        perf.strikes[perf.lvl] = (perf.strikes[perf.lvl] || 0) + 1;
        setPerfLevel(perf.lvl + 1); perf.slow = 0; perf.skip = 2;
      }
    } else {
      perf.slow = 0;
      if (fps > 57 && perf.lvl > 0 && (perf.strikes[perf.lvl - 1] || 0) < 2) {
        if (++perf.fast >= 15) { setPerfLevel(perf.lvl - 1); perf.fast = 0; perf.skip = 2; }
      } else perf.fast = 0;
    }
  }

  function frame(now) {
    govern(now);
    const t = clock.getElapsedTime();
    if (landPoints.visible) landPoints.material.uniforms.uTime.value = t;

    const free = cine.on ? cine.free : mode === 'explore';
    if (free) { controls.update(); clampTarget(); curLook.copy(controls.target); }
    else if (cine.on) applyCine(t);
    else applyCamera(t);
    if (!pointerDown) {
      const id = pickAt();
      if (id !== picked) { picked = id; canvas.style.cursor = id ? 'pointer' : 'grab'; if (hoverCb) hoverCb(id); }
    }
    const hovered = picked || listHover;

    pins.forEach(p => {
      const s = p.state, hov = p.e.id === hovered ? 1 : 0;
      s.hover += (hov - s.hover) * 0.15;
      const lit = s.lit, sel = s.sel;
      const boost = 1 + 0.5 * focus.amt * lit;
      const height = p.h * s.grow * (0.18 + 0.82 * lit) * (1 + sel * 0.25 + s.hover * 0.2) * boost;
      // no tālienes punkti un to klikšķa zona kļūst lielāki, lai tos vienmēr var trāpīt
      const kk = THREE.MathUtils.clamp(camera.position.distanceTo(p.group.position) / 7, 0.8, 2.8);
      p.hit.scale.set(kk * 1.2, Math.max(0.05, height + 0.05 * kk), kk * 1.2);
      p.beam.scale.y = Math.max(0.0001, height);
      p.beam.scale.x = p.beam.scale.z = (1 + s.hover * 0.8 + sel * 0.6) * Math.sqrt(kk);
      p.head.position.y = height; p.halo.position.y = height;
      const pulse = reduced ? 1 : 1 + Math.sin(t * 2.2 + p.h * 9) * 0.08;
      p.head.scale.setScalar((0.6 + 0.4 * lit + s.hover * 0.7 + sel * 0.5) * s.grow * kk + 0.0001);
      p.halo.scale.setScalar((0.1 + s.hover * 0.16 + sel * 0.16) * lit * pulse * s.grow * kk + 0.0001);
      p.mats[0].color.copy(cA).lerp(cR, lit); p.mats[1].color.copy(cA).lerp(cR, lit).lerp(cW, sel * 0.3);
      p.mats[0].opacity = 0.4 + 0.6 * lit; p.mats[2].opacity = 0.9 * lit;
      p.ring.scale.setScalar(1 + s.hover * 0.5 + sel * (reduced ? 1 : 0.3));
      p.mats[3].opacity = (0.15 + 0.75 * lit) * s.grow;
      p.top.set(p.group.position.x, p.group.position.y + height, p.group.position.z);
    });

    updatePulse(t);
    updateLife(t, Math.min(0.05, t - fxLast));
    const dt = Math.min(0.05, t - fxLast); fxLast = t;
    if (fx) fx.update(dt);
    for (let i = fxDying.length - 1; i >= 0; i--) { if (fxDying[i].group.parent) fxDying[i].update(dt); else fxDying.splice(i, 1); }
    updateShadow();
    renderer.render(scene, camera);
    updateLabels(hovered);
    requestAnimationFrame(frame);
  }

  const tip = { el: null };
  function updateLabels(hovered) {
    const w = innerWidth, h = innerHeight;
    // stilu maina tikai tad, ja tas tiešām mainījies (pārlūkam mazāk darba katrā kadrā)
    labels.forEach(l => {
      tmp.copy(l.v).project(camera);
      let vis = tmp.z < 1 && Math.abs(tmp.x) < 1.1 && Math.abs(tmp.y) < 1.1;
      if (vis && l.p.kind === 'town') vis = camera.position.distanceTo(l.v) < 7.5;   // mazās pilsētas – tikai pietuvinot
      const o = vis ? '' : '0';
      if (o !== l.o) { l.o = o; l.el.style.opacity = o; }
      const tr = `translate(${((tmp.x * 0.5 + 0.5) * w).toFixed(1)}px, ${((-tmp.y * 0.5 + 0.5) * h).toFixed(1)}px)`;
      if (tr !== l.tr) { l.tr = tr; l.el.style.transform = tr; }
    });
    if (!tip.el) return;
    const p = hovered && pins.find(p => p.e.id === hovered);
    if (p) {
      tmp.copy(p.top).project(camera);
      tip.el.style.transform = `translate(${(tmp.x * 0.5 + 0.5) * w}px, ${(-tmp.y * 0.5 + 0.5) * h}px)`;
      if (shown !== hovered) {
        shown = hovered;
        tip.el.innerHTML = `<span class="tip-year">${yearLabel(p.e, LANG)}</span><span class="tip-title">${hang(tx(p.e).title)}</span><span class="tip-place">${esc(tx(p.e).place)}</span>`;
      }
      tip.el.classList.add('is-on');
    } else if (shown) { tip.el.classList.remove('is-on'); shown = null; }
  }

  // ēnu kamera: visa karte vai (kino laikā) tikai notikuma apkārtne → asākas ēnas
  let key = null;
  const shadowBox = { x: 0.2, z: 0.3, r: 6.5 };
  function setShadowBox(x, z, r) {
    Object.assign(shadowBox, { x, z, r });
    key.target.position.set(x, 0, z);
    key.position.set(x - 6, 5, z - 5);
    Object.assign(key.shadow.camera, { left: -r, right: r, top: r, bottom: -r });
    key.shadow.camera.updateProjectionMatrix();
  }
  function updateShadow() {
    if (!key || !key.castShadow) return;
    const want = cine.on ? [cine.T.x, cine.T.z, 1.5] : [0.2, 0.3, 6.5];
    const k = 0.06, nx = shadowBox.x + (want[0] - shadowBox.x) * k, nz = shadowBox.z + (want[1] - shadowBox.z) * k, nr = shadowBox.r + (want[2] - shadowBox.r) * k;
    if (Math.abs(nr - shadowBox.r) > 0.002 || Math.abs(nx - shadowBox.x) > 0.001 || Math.abs(nz - shadowBox.z) > 0.001) setShadowBox(nx, nz, nr);
  }

  function resize() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const k = fitK();
    scene.fog.near = 18 * k; scene.fog.far = 42 * k; camera.far = 80 * k; camera.updateProjectionMatrix();
    if (controls) controls.maxDistance = 22 * k;
    applyShift();
  }

  /* ---------- Dzīva karte: mākoņi ar ēnām, vējš kokos, putni, laivas, kompass, vilkšanas norāde ----------
     Ideja no lielajām interaktīvajām kartēm: ainava nekad nav pilnīgi nekustīga. */
  const NCL = 12;            // mākoņu skaits (tik pat ēnu terēnā)
  const CLOUD_GLSL = `
    #define NCL ${NCL}
    uniform vec4 uClouds[NCL]; uniform float uCloudK;
    float cloudShade(vec2 p) {
      float s = 0.0;
      for (int i = 0; i < NCL; i++) { vec4 c = uClouds[i]; vec2 d = (p - c.xy) / c.z; d.y *= 1.5; s += exp(-dot(d, d) * 2.4) * c.w; }
      return 1.0 - uCloudK * clamp(s, 0.0, 1.0);
    }`;
  const clouds = [], flocks = [], boats = [];
  let compassEl = null, compassNeedle = null, dragEl = null, dragged = false, lifeOn = false;
  const LIGHT = new THREE.Vector3(-6, 5, -5).normalize();
  function cloudTex() {
    const c = document.createElement('canvas'); c.width = 256; c.height = 128;
    const g = c.getContext('2d');
    for (let i = 0; i < 14; i++) {
      const x = 40 + Math.random() * 176, y = 52 + Math.random() * 36 - Math.abs(x - 128) * 0.12, r = 22 + Math.random() * 30;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(0.6, 'rgba(250,252,250,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    }
    // apakša nedaudz pelēcīgāka – mākonis izskatās apjomīgs
    g.globalCompositeOperation = 'source-atop';
    const sh = g.createLinearGradient(0, 40, 0, 128); sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(150,165,160,0.45)');
    g.fillStyle = sh; g.fillRect(0, 0, 256, 128);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
  }
  function buildLife() {
    const mobile = innerWidth < 700;
    const texs = [cloudTex(), cloudTex(), cloudTex()];
    for (let i = 0; i < NCL; i++) {
      const g = new THREE.Group(), s = 1.4 + Math.random() * 1.6;
      const n = mobile ? 1 : 2;
      for (let k = 0; k < n; k++) {
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: texs[(i + k) % 3], transparent: true, depthWrite: false, opacity: 0, fog: true }));
        sp.scale.set(s * (1 - k * 0.25), s * 0.5 * (1 - k * 0.25), 1); sp.position.set((k - 0.5) * s * 0.35, k * 0.08, (Math.random() - 0.5) * 0.3);
        sp.renderOrder = 9; g.add(sp);
      }
      g.position.set(-7 + (i / NCL) * 14 + Math.random() * 0.8, 1.35 + Math.random() * 0.7, -3.4 + Math.random() * 6.6);
      g.userData = { s, sp: 0.035 + Math.random() * 0.03, a: 0.42 + Math.random() * 0.25 };
      clouds.push(g); scene.add(g);
    }
    // putnu bari
    const wing = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, -1, 0.3, -0.6, 0, 0, -0.25, 0, 0, 0, 1, 0.3, -0.6, 0, 0, -0.25], 3));
    wing.computeVertexNormals();
    const birdMat = new THREE.MeshBasicMaterial({ color: lin('#2E3A32'), side: THREE.DoubleSide });
    for (let f = 0; f < (mobile ? 2 : 4); f++) {
      const g = new THREE.Group(), list = [];
      for (let i = 0; i < 7; i++) { const b = new THREE.Mesh(wing, birdMat); b.scale.setScalar(0.014); const row = Math.ceil(i / 2), side = i % 2 ? 1 : -1; b.position.set(side * row * 0.03, Math.random() * 0.01, row * 0.035); b.userData.ph = Math.random() * 6; g.add(b); list.push(b); }
      const ang = Math.random() * Math.PI * 2;
      g.position.set(-4 + Math.random() * 8, 0.32 + Math.random() * 0.25, -2.5 + Math.random() * 5);
      g.userData = { ang, sp: 0.16 + Math.random() * 0.08, turn: (Math.random() - 0.5) * 0.12, list };
      flocks.push(g); scene.add(g);
    }
    // burulaivas Rīgas jūras līcī un Baltijas jūrā
    const routes = [[23.35, 57.45, 0.45], [23.9, 57.75, 0.3], [20.65, 56.95, 0.35], [20.75, 56.35, 0.28]];
    routes.forEach(([lon, lat, r], i) => {
      const [cx, cz] = proj(lon, lat), b = new THREE.Group();
      const hull = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.012, 0.016), new THREE.MeshStandardMaterial({ color: lin(i % 2 ? '#6A4A32' : '#F2EEE4'), roughness: 0.8 }));
      hull.position.y = 0.006; b.add(hull);
      const sail = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.045, 3).scale(1, 1, 0.15), new THREE.MeshStandardMaterial({ color: lin('#FBF8F0'), roughness: 0.9 }));
      sail.position.set(0.004, 0.034, 0); b.add(sail);
      b.traverse(o => { if (o.isMesh) o.castShadow = true; });
      b.userData = { cx, cz, r, ph: Math.random() * 6, sp: (0.025 + Math.random() * 0.02) / r * (i % 2 ? 1 : -1) };
      b.position.y = -0.016; boats.push(b); scene.add(b);
    });
    // kompass (pagriežas līdz ar kameru) un vilkšanas norāde
    // kompass ir arī poga: izpētes režīmā klikšķis pagriež karti ar ziemeļiem uz augšu
    compassEl = document.createElement('button'); compassEl.type = 'button'; compassEl.className = 'compass'; compassEl.tabIndex = -1;
    compassEl.addEventListener('click', north);
    compassEl.innerHTML = '<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="29" class="c-ring"/><circle cx="32" cy="32" r="22" class="c-ring2"/>' +
      Array.from({ length: 24 }, (_, i) => { const a = i / 24 * Math.PI * 2, r1 = i % 6 ? 26 : 23.5; return `<line x1="${32 + Math.sin(a) * r1}" y1="${32 - Math.cos(a) * r1}" x2="${32 + Math.sin(a) * 28}" y2="${32 - Math.cos(a) * 28}"/>`; }).join('') +
      '<g class="c-needle"><path d="M32 9 L36.5 32 L32 29 L27.5 32 Z" class="c-n"/><path d="M32 55 L36.5 32 L32 35 L27.5 32 Z" class="c-s"/><text x="32" y="7.5">N</text></g></svg>';
    labelsEl.appendChild(compassEl); compassNeedle = compassEl.querySelector('.c-needle');
    dragEl = document.createElement('div'); dragEl.className = 'drag-hint'; dragEl.setAttribute('aria-hidden', 'true');
    labelsEl.appendChild(dragEl); relabelLife();
    canvas.addEventListener('pointermove', e => { if (dragEl) dragEl.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`; });
    canvas.addEventListener('pointerdown', () => { if (mode === 'explore') { dragged = true; dragEl.classList.remove('is-on'); } });
  }
  function relabelLife() {
    if (compassEl) { const l = typeof LANG !== 'undefined' && LANG === 'en' ? 'Turn north up' : 'Pagriezt ar ziemeļiem uz augšu'; compassEl.setAttribute('aria-label', l); compassEl.title = l; }
    if (dragEl) dragEl.innerHTML = typeof LANG !== 'undefined' && LANG === 'en' ? '<b>Drag</b><span>to move</span>' : '<b>Velc</b><span>lai grozītu</span>'; }
  const fwd = new THREE.Vector3();
  function updateLife(t, dt) {
    const show = !!(decor && decor.visible);
    if (!lifeOn && show) { lifeOn = true; compassEl.classList.add('is-on'); }
    U.uTime.value = reduced ? 0 : t;
    // mākoņi slīd ar vēju; tuvu kamerai – izgaist; to ēnas krīt uz zemes (gaismas virzienā)
    clouds.forEach((c, i) => {
      const d = c.userData;
      if (!reduced) { c.position.x += d.sp * dt; if (c.position.x > 7.5) c.position.x = -7.5; }
      const dist = camera.position.distanceTo(c.position);
      const a = d.a * THREE.MathUtils.smoothstep(dist, 0.9, 2.6) * (cine.on ? 0.55 : 1) * U.uGrow.value;
      c.children.forEach(s => { s.material.opacity = a; });
      const k = c.position.y / LIGHT.y;
      U.uClouds.value[i].set(c.position.x - LIGHT.x * k, c.position.z - LIGHT.z * k, d.s * 0.42, U.uGrow.value);
    });
    flocks.forEach(f => {
      const d = f.userData; f.visible = show;
      if (reduced) return;
      d.ang += d.turn * dt; f.rotation.y = d.ang;
      f.position.x -= Math.sin(d.ang) * d.sp * dt; f.position.z -= Math.cos(d.ang) * d.sp * dt;
      if (Math.abs(f.position.x) > 6) f.position.x = -Math.sign(f.position.x) * 5.9;
      if (Math.abs(f.position.z) > 4) f.position.z = -Math.sign(f.position.z) * 3.9;
      d.list.forEach(b => { b.scale.y = 0.014 * (0.3 + Math.abs(Math.sin(t * 7 + b.userData.ph)) * 1.3); b.position.y = Math.sin(t * 1.3 + b.userData.ph) * 0.006; });
    });
    boats.forEach(b => {
      const d = b.userData; b.visible = show;
      const a = d.ph + (reduced ? 0 : t * d.sp);
      b.position.x = d.cx + Math.cos(a) * d.r; b.position.z = d.cz + Math.sin(a) * d.r * 0.6;
      b.rotation.y = -a + (d.sp > 0 ? -Math.PI / 2 : Math.PI / 2); b.rotation.z = reduced ? 0 : Math.sin(t * 1.7 + d.ph) * 0.08;
    });
    // kompass: ziemeļi ir -z
    camera.getWorldDirection(fwd);
    if (compassNeedle) compassNeedle.style.transform = `rotate(${Math.atan2(fwd.x, -fwd.z) * -180 / Math.PI}deg)`;
    if (dragEl) dragEl.classList.toggle('is-on', mode === 'explore' && !dragged && !pointerDown && !picked);
  }

  /* ---------- Publiskās funkcijas ---------- */
  function init(opts) {
    canvas = opts.canvas; labelsEl = opts.labels; tip.el = opts.tip;
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 700 ? 1.5 : 2));
    renderer.outputEncoding = THREE.sRGBEncoding;
    // spilgtākas krāsas visai ainai: katram pikselim nedaudz pastiprina piesātinājumu (lēti – dažas reizināšanas)
    if (!THREE.ShaderChunk.output_fragment.includes('VIVID')) THREE.ShaderChunk.output_fragment = THREE.ShaderChunk.output_fragment.replace(
      'gl_FragColor = vec4( outgoingLight, diffuseColor.a );',
      '// VIVID\noutgoingLight = max(mix(vec3(dot(outgoingLight, vec3(0.2126, 0.7152, 0.0722))), outgoingLight, 1.25), 0.0);\ngl_FragColor = vec4( outgoingLight, diffuseColor.a );');
    scene = new THREE.Scene();
    scene.fog = new THREE.Fog(lin(COL.fog), 18, 42);
    camera = new THREE.PerspectiveCamera(30, innerWidth / innerHeight, 0.1, 80);
    clock = new THREE.Clock();

    // gaisma no ziemeļrietumiem – kā klasiskajā reljefa ēnojumā
    scene.add(new THREE.HemisphereLight(0xffffff, 0x6f7f5a, 0.55));
    key = new THREE.DirectionalLight(0xfff6e6, 1.35); key.position.set(-6, 5, -5); scene.add(key, key.target);
    const fill = new THREE.DirectionalLight(0xdfe9ff, 0.3); fill.position.set(6, 6, 6); scene.add(fill);
    // īstas ēnas (reljefs, koki, mājas, pilis) – tikai lielākos ekrānos
    if (innerWidth >= 700) {
      renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
      Object.assign(key.shadow.camera, { near: 0.5, far: 25 });
      key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02;
      setShadowBox(0.2, 0.3, 6.5);
    }

    buildLand(); buildTrees(); buildTowns(); buildForts(); buildRails(); buildRoads();
    buildRivers(); buildPins(); buildLabels(); buildShock(); buildMinis(); buildLife();
    setYear(2026, 0);

    controls = new THREE.OrbitControls(camera, canvas);
    Object.assign(controls, { enabled: false, enableDamping: true, dampingFactor: 0.07, enablePan: true, screenSpacePanning: false,
      minDistance: 1.0, maxDistance: 22, maxPolarAngle: Math.PI * 0.42, minPolarAngle: 0.12, rotateSpeed: 0.6, zoomSpeed: 0.8, panSpeed: 0.9 });

    // uz stara var uzklikšķināt jebkurā brīdī – arī ritinot stāstu
    canvas.addEventListener('pointermove', e => {
      onMove(e);
      // karti var vilkt jebkurā brīdī: ritinot stāstu, vilkšana atver brīvo skatu
      if (!pointerDown || !e.isTrusted || controls.enabled) return;
      const dx = e.clientX - pointerDown[0], dy = e.clientY - pointerDown[1];
      const far = e.pointerType === 'touch' ? Math.abs(dx) > 14 && Math.abs(dx) > Math.abs(dy) * 1.4 : Math.hypot(dx, dy) > 6;
      if (!far) return;
      if (cine.on) freeCine(e);
      else if (mode === 'story' && freeCb && U.uGrow.value > 0.5) { freeCb(); if (mode === 'explore') handOff(e); }
    });
    canvas.addEventListener('pointerdown', e => {
      onMove(e); pointerDown = [e.clientX, e.clientY];
      canvas.style.cursor = 'grabbing';
      if (e.isTrusted && cine.on && !cine.free && !pickAt()) freeCine(e);   // stāstā – uzreiz brīvs skats
    });
    // Ctrl + ritenis (vai divu pirkstu saspiešana uz skārienpaliktņa) – tuvina arī ritinot stāstu
    canvas.addEventListener('wheel', e => {
      if (controls.enabled) return;
      if (cine.on) { freeCine(null); return; }
      if (!e.ctrlKey || mode !== 'story' || !freeCb || U.uGrow.value < 0.5) return;
      e.preventDefault();
      freeCb(); if (mode === 'explore') { controls.update(); zoom(e.deltaY < 0 ? 1 : -1); }
    }, { passive: false });
    canvas.addEventListener('pointerup', e => {
      if (!pointerDown) return;
      const moved = Math.hypot(e.clientX - pointerDown[0], e.clientY - pointerDown[1]);
      pointerDown = null;
      canvas.style.cursor = picked ? 'pointer' : 'grab';
      if (moved < 8) { onMove(e); const id = pickAt(); if (id && pickCb) pickCb(id); }
    });
    canvas.addEventListener('pointercancel', () => { pointerDown = null; });
    canvas.addEventListener('pointerleave', () => { mouse.set(-9, -9); });
    addEventListener('resize', resize);

    // sākuma stāvoklis: kamera augstu virs kartes, zeme vēl nav redzama
    Object.assign(cam, sph([0, 0, 0], 30 * fitK(), 6, 0), { shift: 0 });
    if (!reduced) {
      terrain.material.opacity = 0; slabMats.forEach(m => { m.opacity = 0; }); slab.scale.y = 0.001;
      outline.material.opacity = 0; shadow.material.opacity = 0; sea.material.opacity = 0;
    } else terrain.material.transparent = false;
    resize();
    perf.levels = perfLevels();
    requestAnimationFrame(frame);
  }

  function intro() {
    if (reduced) { Object.assign(cam, preset('hero')); applyShift(); decor.visible = true; applyYear(); return; }
    const u = landPoints.material.uniforms;
    camTween = gsap.to(cam, { ...preset('hero'), duration: 4.4, ease: 'power3.inOut' });
    const tl = gsap.timeline({ onComplete: () => { landPoints.visible = false; terrain.material.transparent = false; terrain.material.needsUpdate = true; } });
    tl.to(u.uProgress, { value: 1, duration: 3.2, ease: 'power2.out' }, 0)
      .to(sea.material, { opacity: 1, duration: 2.4 }, 0.6)
      .to(slab.scale, { y: 1, duration: 1.4, ease: 'power3.out' }, 2.2)
      .to(slabMats, { opacity: 1, duration: 1.0 }, 2.2)
      .to(terrain.material, { opacity: 1, duration: 1.4, ease: 'power2.inOut' }, 2.5)
      .to(u.uFade, { value: 0, duration: 1.4 }, 3.0)
      .to(shadow.material, { opacity: 1, duration: 1.6 }, 2.2)
      .to(outline.material, { opacity: 0.7, duration: 1.2 }, 2.8)
      .to(rivers.map(r => r.material), { opacity: 1, duration: 1.2 }, 3.0)
      .fromTo(labelsEl, { opacity: 0 }, { opacity: 1, duration: 1.2 }, 3.4)
      .to(U.uGrow, { value: 1, duration: 1.8, ease: 'power2.out' }, 2.9)
      .call(() => { decor.visible = true; applyYear(); }, null, 3.3);
    pins.forEach((p, i) => tl.to(p.state, { grow: 1, duration: 1.1, ease: 'back.out(1.6)' }, 3.2 + i * 0.035));
    return tl;
  }

  // kamera seko arī nobīdei (cam.shift), kad mainās skats
  gsap.ticker.add(() => { if (camera) applyShift(); });

  return { init, intro, show, select, highlight, setExplore, zoom, glide, north, relabel, setEra, cineFly, endCine, screenOf, setYear, clearMinis,
    onYear: cb => { yearCb = cb; if (cb) cb(Math.round(time.y)); },
    onFree: cb => { freeCb = cb; },
    onPick: cb => { pickCb = cb; }, onHover: cb => { hoverCb = cb; }, onLand: cb => { landCb = cb; } };
})();
