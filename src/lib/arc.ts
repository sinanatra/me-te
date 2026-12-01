export type ArcOptions = {
	curve: 'ring' | 'line';
	frontAngle: number;
	sweep: number;
	radius: number;
	centerY: number;
	spiral: number;
	startX: number;
	startY: number;
	endX: number;
	endY: number;
	step: number;
	farScale: number;
	blur: number;
	size: number;
	frontTurn: number;
	endTurn: number;
	turnEase: number;
	wave: number;
	waves: number;
	lift: number;
	twist: number;
	phase: number;
	damp: number;
	vary: boolean;
	scatter: number;
	tilt: number;
	hinge: boolean;
};

export const ARC: ArcOptions = {
	curve: 'ring',
	frontAngle: 200,
	sweep: 110,
	radius: 0.43,
	centerY: 0.53,
	spiral: 0,
	startX: 0.45,
	startY: 0.68,
	endX: 1,
	endY: 0.08,
	step: 0.15,
	farScale: 0.06,
	blur: 3,
	size: 1,
	frontTurn: 4,
	endTurn: 90,
	turnEase: 1.4,
	wave: 0.075,
	waves: 1.25,
	lift: 0,
	twist: 0,
	phase: 0,
	damp: 1,
	vary: true,
	scatter: 0,
	tilt: 0,
	hinge: true
};

const scattered: Partial<ArcOptions> = {
	sweep: 85,
	radius: 0.5,
	centerY: 0.45,
	spiral: 0.52,
	step: 0.2,
	size: 0.98,
	frontTurn: 0,
	endTurn: 0,
	turnEase: 3,
	wave: 0.185,
	waves: 1.85,
	vary: false,
	scatter: 0.35,
	tilt: 14,
	hinge: false
};

const curve: Partial<ArcOptions> = { frontTurn: 0, endTurn: 20, turnEase: 1.4, vary: true, scatter: 0, tilt: 0, hinge: true };

export const LOOKS: Partial<ArcOptions>[] = [
	{ ...scattered, curve: 'line' },
	scattered,
	{ endTurn: 0, turnEase: 3, wave: 0, vary: false, scatter: 0.35, tilt: 14, hinge: false },
	{
		curve: 'line',
		startY: 0.5,
		endY: 0.19,
		step: 0.25,
		farScale: 0.39,
		size: 1.27,
		frontTurn: 0,
		endTurn: 0,
		turnEase: 3,
		wave: 0,
		waves: 0.85,
		scatter: 0.69
	},
	{ curve: 'line', startX: 0.51, startY: 0.74, endY: 0, endTurn: 0, wave: 0.18, waves: 0.25 },
	{ ...curve, curve: 'line', startX: 0.5, startY: 0.76, endX: 0.5, endY: 0.04, wave: 0.3, waves: 1.5, damp: 0.4 },
	{ ...curve, curve: 'line', startX: 0.22, startY: 0.55, endX: 0.95, endY: 0.35, wave: 0, lift: 0.2, waves: 1.25, damp: 0.3, endTurn: 50 },
	{ ...curve, curve: 'line', startX: 0.5, startY: 0.72, endX: 0.62, endY: 0.06, wave: 0.22, lift: 0.07, twist: 90, waves: 2.25, damp: 0.2, farScale: 0.12 },
	{ ...curve, curve: 'line', startX: 0.18, startY: 0.8, endX: 0.85, endY: 0.08, wave: 0.2, waves: 1, damp: 0.6, endTurn: 30 },
	{ ...curve, sweep: 300, spiral: 0.4, wave: 0.16, waves: 3, damp: 0, endTurn: 30 },
	{ ...curve, sweep: 420, spiral: 0.85, step: 0.12, farScale: 0.05, wave: 0.1, lift: 0.08, twist: 90, waves: 4, damp: 0.3, endTurn: 40 },
	{ ...curve, curve: 'line', startX: 0.5, startY: 0.7, endX: 0.5, endY: 0.1, wave: 0.25, waves: 0.75, phase: 90, damp: 0.5 }
];

export const lookAt = (index: number): ArcOptions => ({ ...ARC, ...LOOKS[index] });

export function randomLookIndex(except = -1): number {
	if (LOOKS.length < 2) return 0;
	let index;
	do index = Math.floor(Math.random() * LOOKS.length);
	while (index === except);
	return index;
}

export const randomLook = (): ArcOptions => lookAt(randomLookIndex());

export const PRESETS: Record<string, Partial<ArcOptions>> = {
	...Object.fromEntries(LOOKS.map((look, i) => [`Look ${i + 1}`, look])),
	Ring: {},
	Spiral: { sweep: 470, spiral: 0.85, step: 0.12, farScale: 0.05, endTurn: 40, wave: 0, vary: false, hinge: false },
	Road: { curve: 'line', startY: 0.7, endY: 0.06, wave: 0.18, waves: 1.5 },
	Diagonal: { curve: 'line', startX: 0.5, startY: 0.7, endX: 0.08, endY: 0.1, endTurn: 30, wave: 0, vary: false, hinge: false },
	Tunnel: { curve: 'line', startY: 0.62, endX: 1, endY: 0.5, farScale: 0.03, endTurn: 70, wave: 0, vary: false },
	Scattered: { scatter: 0.35, tilt: 14, endTurn: 50, wave: 0, vary: false, hinge: false }
};

export type ArcField = {
	key: keyof ArcOptions;
	label: string;
	min: number;
	max: number;
	step: number;
	only?: ArcOptions['curve'];
};

export const FIELDS: { group: string; fields: ArcField[] }[] = [
	{
		group: 'Ring',
		fields: [
			{ key: 'frontAngle', label: 'Front angle', min: 90, max: 270, step: 1, only: 'ring' },
			{ key: 'sweep', label: 'Sweep', min: 20, max: 720, step: 5, only: 'ring' },
			{ key: 'radius', label: 'Radius', min: 0.1, max: 0.8, step: 0.01, only: 'ring' },
			{ key: 'centerY', label: 'Centre height', min: 0.2, max: 0.9, step: 0.01, only: 'ring' },
			{ key: 'spiral', label: 'Spiral', min: 0, max: 1, step: 0.01, only: 'ring' }
		]
	},
	{
		group: 'Line',
		fields: [
			{ key: 'startX', label: 'Start x', min: 0, max: 1, step: 0.01, only: 'line' },
			{ key: 'startY', label: 'Start y', min: 0, max: 1, step: 0.01, only: 'line' },
			{ key: 'endX', label: 'End x', min: 0, max: 1, step: 0.01, only: 'line' },
			{ key: 'endY', label: 'End y', min: 0, max: 1, step: 0.01, only: 'line' }
		]
	},
	{
		group: 'Cards',
		fields: [
			{ key: 'size', label: 'Size', min: 0.4, max: 1.4, step: 0.01 },
			{ key: 'step', label: 'Spacing', min: 0.04, max: 0.6, step: 0.01 },
			{ key: 'farScale', label: 'Last card size', min: 0.02, max: 0.6, step: 0.01 },
			{ key: 'blur', label: 'Depth blur', min: 0, max: 12, step: 0.5 },
			{ key: 'frontTurn', label: 'Front turn', min: 0, max: 60, step: 1 },
			{ key: 'endTurn', label: 'End turn', min: 0, max: 90, step: 1 },
			{ key: 'turnEase', label: 'Turn easing', min: 0.3, max: 3, step: 0.05 }
		]
	},
	{
		group: 'Variation',
		fields: [
			{ key: 'wave', label: 'Wave', min: 0, max: 0.4, step: 0.005 },
			{ key: 'waves', label: 'Wave count', min: 0.25, max: 4, step: 0.05 },
			{ key: 'lift', label: 'Lift', min: 0, max: 0.4, step: 0.005 },
			{ key: 'twist', label: 'Twist', min: 0, max: 180, step: 1 },
			{ key: 'phase', label: 'Phase', min: 0, max: 360, step: 1 },
			{ key: 'damp', label: 'Damping', min: 0, max: 1, step: 0.01 },
			{ key: 'scatter', label: 'Scatter', min: 0, max: 1, step: 0.01 },
			{ key: 'tilt', label: 'Tilt', min: 0, max: 45, step: 1 }
		]
	}
];
