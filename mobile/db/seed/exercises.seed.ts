// GymRats: catálogo inicial de ejercicios (100).
//
// Esta es la FUENTE de la semilla, no una tabla de consulta en tiempo de ejecución.
// - Al iniciar la app, se inserta en la tabla de ejercicios de SQLite (solo los que falten).
// - Todas las pantallas consultan la base de datos, no este archivo.
// - Los IDs son estables y NUNCA se cambian: las rutinas y el historial los referencian.
// - Para añadir ejercicios, se agregan al final y se sube CATALOG_VERSION.
// - Los ejercicios creados por el usuario viven solo en la base de datos (isCustom).

export type Zone = 'Brazos' | 'Espalda' | 'Hombros' | 'Pecho' | 'Piernas';

export type Muscle =
  | 'Bíceps'
  | 'Tríceps'
  | 'Antebrazo'
  | 'Espalda'
  | 'Trapecio'
  | 'Hombro'
  | 'Pecho'
  | 'Cuádriceps'
  | 'Isquiotibiales'
  | 'Glúteos'
  | 'Aductores'
  | 'Pantorrillas';

export interface ExerciseSeed {
  id: string; // estable, en minúsculas y con guiones; no se modifica nunca
  name: string;
  zone: Zone; // zona para filtrar el catálogo
  muscle: Muscle; // músculo principal; sirve para el subtítulo de las rutinas
}

export const CATALOG_VERSION = 1;

export const EXERCISE_SEED: ExerciseSeed[] = [
  // BRAZOS
  { id: 'curl-con-barra-recta', name: 'Curl con barra recta', zone: 'Brazos', muscle: 'Bíceps' },
  { id: 'curl-con-barra-z', name: 'Curl con barra Z', zone: 'Brazos', muscle: 'Bíceps' },
  { id: 'curl-con-mancuernas-alterno', name: 'Curl con mancuernas alterno', zone: 'Brazos', muscle: 'Bíceps' },
  { id: 'curl-martillo', name: 'Curl martillo', zone: 'Brazos', muscle: 'Bíceps' },
  { id: 'curl-predicador', name: 'Curl predicador', zone: 'Brazos', muscle: 'Bíceps' },
  { id: 'curl-concentrado', name: 'Curl concentrado', zone: 'Brazos', muscle: 'Bíceps' },
  { id: 'curl-en-polea-baja', name: 'Curl en polea baja', zone: 'Brazos', muscle: 'Bíceps' },
  { id: 'curl-inclinado-en-banco', name: 'Curl inclinado en banco', zone: 'Brazos', muscle: 'Bíceps' },
  { id: 'press-frances-con-barra-z', name: 'Press francés con barra Z', zone: 'Brazos', muscle: 'Tríceps' },
  { id: 'extension-de-triceps-en-polea-alta-con-cuerda', name: 'Extensión de tríceps en polea alta con cuerda', zone: 'Brazos', muscle: 'Tríceps' },
  { id: 'extension-de-triceps-con-barra-en-polea', name: 'Extensión de tríceps con barra en polea', zone: 'Brazos', muscle: 'Tríceps' },
  { id: 'fondos-en-paralelas-triceps', name: 'Fondos en paralelas (tríceps)', zone: 'Brazos', muscle: 'Tríceps' },
  { id: 'fondos-en-banco', name: 'Fondos en banco', zone: 'Brazos', muscle: 'Tríceps' },
  { id: 'press-cerrado', name: 'Press cerrado', zone: 'Brazos', muscle: 'Tríceps' },
  { id: 'extension-de-triceps-sobre-la-cabeza-con-mancuerna', name: 'Extensión de tríceps sobre la cabeza con mancuerna', zone: 'Brazos', muscle: 'Tríceps' },
  { id: 'patada-de-triceps', name: 'Patada de tríceps', zone: 'Brazos', muscle: 'Tríceps' },
  { id: 'extension-de-triceps-sobre-la-cabeza-con-cuerda', name: 'Extensión de tríceps sobre la cabeza con cuerda', zone: 'Brazos', muscle: 'Tríceps' },
  { id: 'curl-de-muneca-con-barra', name: 'Curl de muñeca con barra', zone: 'Brazos', muscle: 'Antebrazo' },
  { id: 'curl-de-muneca-inverso', name: 'Curl de muñeca inverso', zone: 'Brazos', muscle: 'Antebrazo' },
  { id: 'curl-inverso-con-barra', name: 'Curl inverso con barra', zone: 'Brazos', muscle: 'Antebrazo' },
  // ESPALDA
  { id: 'dominadas', name: 'Dominadas', zone: 'Espalda', muscle: 'Espalda' },
  { id: 'dominadas-supinas', name: 'Dominadas supinas', zone: 'Espalda', muscle: 'Espalda' },
  { id: 'dominadas-con-agarre-neutro', name: 'Dominadas con agarre neutro', zone: 'Espalda', muscle: 'Espalda' },
  { id: 'jalon-al-pecho', name: 'Jalón al pecho', zone: 'Espalda', muscle: 'Espalda' },
  { id: 'jalon-al-pecho-con-agarre-cerrado', name: 'Jalón al pecho con agarre cerrado', zone: 'Espalda', muscle: 'Espalda' },
  { id: 'jalon-con-agarre-supino', name: 'Jalón con agarre supino', zone: 'Espalda', muscle: 'Espalda' },
  { id: 'remo-con-barra', name: 'Remo con barra', zone: 'Espalda', muscle: 'Espalda' },
  { id: 'remo-con-mancuerna-a-una-mano', name: 'Remo con mancuerna a una mano', zone: 'Espalda', muscle: 'Espalda' },
  { id: 'remo-en-polea-baja', name: 'Remo en polea baja', zone: 'Espalda', muscle: 'Espalda' },
  { id: 'remo-en-maquina', name: 'Remo en máquina', zone: 'Espalda', muscle: 'Espalda' },
  { id: 'remo-en-t', name: 'Remo en T', zone: 'Espalda', muscle: 'Espalda' },
  { id: 'remo-pendlay', name: 'Remo Pendlay', zone: 'Espalda', muscle: 'Espalda' },
  { id: 'remo-con-apoyo-del-pecho-en-banco-inclinado', name: 'Remo con apoyo del pecho en banco inclinado', zone: 'Espalda', muscle: 'Espalda' },
  { id: 'peso-muerto-convencional', name: 'Peso muerto convencional', zone: 'Espalda', muscle: 'Espalda' },
  { id: 'hiperextensiones', name: 'Hiperextensiones', zone: 'Espalda', muscle: 'Espalda' },
  { id: 'buenos-dias', name: 'Buenos días', zone: 'Espalda', muscle: 'Espalda' },
  { id: 'pullover-en-polea', name: 'Pullover en polea', zone: 'Espalda', muscle: 'Espalda' },
  { id: 'pullover-con-mancuerna', name: 'Pullover con mancuerna', zone: 'Espalda', muscle: 'Espalda' },
  { id: 'encogimientos-con-barra-trapecio', name: 'Encogimientos con barra (trapecio)', zone: 'Espalda', muscle: 'Trapecio' },
  { id: 'encogimientos-con-mancuernas-trapecio', name: 'Encogimientos con mancuernas (trapecio)', zone: 'Espalda', muscle: 'Trapecio' },
  // HOMBROS
  { id: 'press-militar-con-barra', name: 'Press militar con barra', zone: 'Hombros', muscle: 'Hombro' },
  { id: 'press-de-hombros-con-mancuernas', name: 'Press de hombros con mancuernas', zone: 'Hombros', muscle: 'Hombro' },
  { id: 'press-arnold', name: 'Press Arnold', zone: 'Hombros', muscle: 'Hombro' },
  { id: 'press-de-hombros-en-maquina', name: 'Press de hombros en máquina', zone: 'Hombros', muscle: 'Hombro' },
  { id: 'elevaciones-laterales-con-mancuernas', name: 'Elevaciones laterales con mancuernas', zone: 'Hombros', muscle: 'Hombro' },
  { id: 'elevaciones-laterales-en-polea', name: 'Elevaciones laterales en polea', zone: 'Hombros', muscle: 'Hombro' },
  { id: 'elevaciones-laterales-en-maquina', name: 'Elevaciones laterales en máquina', zone: 'Hombros', muscle: 'Hombro' },
  { id: 'elevaciones-frontales-con-mancuernas', name: 'Elevaciones frontales con mancuernas', zone: 'Hombros', muscle: 'Hombro' },
  { id: 'elevaciones-frontales-con-barra', name: 'Elevaciones frontales con barra', zone: 'Hombros', muscle: 'Hombro' },
  { id: 'elevaciones-frontales-en-polea', name: 'Elevaciones frontales en polea', zone: 'Hombros', muscle: 'Hombro' },
  { id: 'pajaros-con-mancuernas', name: 'Pájaros con mancuernas', zone: 'Hombros', muscle: 'Hombro' },
  { id: 'pajaros-en-maquina', name: 'Pájaros en máquina', zone: 'Hombros', muscle: 'Hombro' },
  { id: 'face-pull', name: 'Face pull', zone: 'Hombros', muscle: 'Hombro' },
  { id: 'remo-al-menton', name: 'Remo al mentón', zone: 'Hombros', muscle: 'Hombro' },
  { id: 'elevacion-posterior-en-polea-cruzada', name: 'Elevación posterior en polea cruzada', zone: 'Hombros', muscle: 'Hombro' },
  { id: 'push-press', name: 'Push press', zone: 'Hombros', muscle: 'Hombro' },
  { id: 'press-landmine', name: 'Press landmine', zone: 'Hombros', muscle: 'Hombro' },
  { id: 'elevacion-en-y-en-banco-inclinado', name: 'Elevación en Y en banco inclinado', zone: 'Hombros', muscle: 'Hombro' },
  { id: 'rotacion-externa-con-mancuerna', name: 'Rotación externa con mancuerna', zone: 'Hombros', muscle: 'Hombro' },
  { id: 'rotacion-externa-en-polea', name: 'Rotación externa en polea', zone: 'Hombros', muscle: 'Hombro' },
  // PECHO
  { id: 'press-de-banca-con-barra', name: 'Press de banca con barra', zone: 'Pecho', muscle: 'Pecho' },
  { id: 'press-inclinado-con-barra', name: 'Press inclinado con barra', zone: 'Pecho', muscle: 'Pecho' },
  { id: 'press-declinado-con-barra', name: 'Press declinado con barra', zone: 'Pecho', muscle: 'Pecho' },
  { id: 'press-con-mancuernas-plano', name: 'Press con mancuernas plano', zone: 'Pecho', muscle: 'Pecho' },
  { id: 'press-inclinado-con-mancuernas', name: 'Press inclinado con mancuernas', zone: 'Pecho', muscle: 'Pecho' },
  { id: 'press-declinado-con-mancuernas', name: 'Press declinado con mancuernas', zone: 'Pecho', muscle: 'Pecho' },
  { id: 'press-en-maquina', name: 'Press en máquina', zone: 'Pecho', muscle: 'Pecho' },
  { id: 'press-inclinado-en-maquina', name: 'Press inclinado en máquina', zone: 'Pecho', muscle: 'Pecho' },
  { id: 'aperturas-con-mancuernas', name: 'Aperturas con mancuernas', zone: 'Pecho', muscle: 'Pecho' },
  { id: 'aperturas-inclinadas-con-mancuernas', name: 'Aperturas inclinadas con mancuernas', zone: 'Pecho', muscle: 'Pecho' },
  { id: 'aperturas-en-maquina', name: 'Aperturas en máquina', zone: 'Pecho', muscle: 'Pecho' },
  { id: 'cruce-de-poleas-de-alto-a-bajo', name: 'Cruce de poleas de alto a bajo', zone: 'Pecho', muscle: 'Pecho' },
  { id: 'cruce-de-poleas-de-bajo-a-alto', name: 'Cruce de poleas de bajo a alto', zone: 'Pecho', muscle: 'Pecho' },
  { id: 'cruce-de-poleas-a-media-altura', name: 'Cruce de poleas a media altura', zone: 'Pecho', muscle: 'Pecho' },
  { id: 'flexiones', name: 'Flexiones', zone: 'Pecho', muscle: 'Pecho' },
  { id: 'flexiones-con-pies-elevados', name: 'Flexiones con pies elevados', zone: 'Pecho', muscle: 'Pecho' },
  { id: 'flexiones-diamante', name: 'Flexiones diamante', zone: 'Pecho', muscle: 'Pecho' },
  { id: 'press-svend', name: 'Press Svend', zone: 'Pecho', muscle: 'Pecho' },
  { id: 'press-con-agarre-neutro-con-mancuernas', name: 'Press con agarre neutro con mancuernas', zone: 'Pecho', muscle: 'Pecho' },
  { id: 'press-en-suelo-con-mancuernas', name: 'Press en suelo con mancuernas', zone: 'Pecho', muscle: 'Pecho' },
  // PIERNAS
  { id: 'sentadilla-con-barra', name: 'Sentadilla con barra', zone: 'Piernas', muscle: 'Cuádriceps' },
  { id: 'sentadilla-frontal', name: 'Sentadilla frontal', zone: 'Piernas', muscle: 'Cuádriceps' },
  { id: 'sentadilla-goblet', name: 'Sentadilla goblet', zone: 'Piernas', muscle: 'Cuádriceps' },
  { id: 'sentadilla-bulgara', name: 'Sentadilla búlgara', zone: 'Piernas', muscle: 'Cuádriceps' },
  { id: 'prensa-de-piernas', name: 'Prensa de piernas', zone: 'Piernas', muscle: 'Cuádriceps' },
  { id: 'hack-squat', name: 'Hack squat', zone: 'Piernas', muscle: 'Cuádriceps' },
  { id: 'zancadas-con-mancuernas', name: 'Zancadas con mancuernas', zone: 'Piernas', muscle: 'Cuádriceps' },
  { id: 'zancadas-caminando', name: 'Zancadas caminando', zone: 'Piernas', muscle: 'Cuádriceps' },
  { id: 'extension-de-cuadriceps', name: 'Extensión de cuádriceps', zone: 'Piernas', muscle: 'Cuádriceps' },
  { id: 'curl-femoral-tumbado', name: 'Curl femoral tumbado', zone: 'Piernas', muscle: 'Isquiotibiales' },
  { id: 'curl-femoral-sentado', name: 'Curl femoral sentado', zone: 'Piernas', muscle: 'Isquiotibiales' },
  { id: 'peso-muerto-rumano', name: 'Peso muerto rumano', zone: 'Piernas', muscle: 'Isquiotibiales' },
  { id: 'peso-muerto-sumo', name: 'Peso muerto sumo', zone: 'Piernas', muscle: 'Glúteos' },
  { id: 'hip-thrust-con-barra', name: 'Hip thrust con barra', zone: 'Piernas', muscle: 'Glúteos' },
  { id: 'puente-de-gluteos', name: 'Puente de glúteos', zone: 'Piernas', muscle: 'Glúteos' },
  { id: 'patada-de-gluteo-en-polea', name: 'Patada de glúteo en polea', zone: 'Piernas', muscle: 'Glúteos' },
  { id: 'abduccion-de-cadera-en-maquina', name: 'Abducción de cadera en máquina', zone: 'Piernas', muscle: 'Glúteos' },
  { id: 'aduccion-de-cadera-en-maquina', name: 'Aducción de cadera en máquina', zone: 'Piernas', muscle: 'Aductores' },
  { id: 'elevacion-de-talones-de-pie', name: 'Elevación de talones de pie', zone: 'Piernas', muscle: 'Pantorrillas' },
  { id: 'elevacion-de-talones-sentado', name: 'Elevación de talones sentado', zone: 'Piernas', muscle: 'Pantorrillas' },
];
