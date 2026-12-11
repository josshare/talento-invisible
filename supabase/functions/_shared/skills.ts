// Dependency-free skill dictionary shared by the frontend (Vite) and the
// market-scan Edge Function (Deno). Keep this file free of imports.

export type Demand = { skill: string; count: number; total: number };

export type Match = {
  coveragePct: number;
  matched: Demand[];
  missing: Demand[];
};

// Each skill lists Spanish terms that signal it, written without accents.
// Terms are matched as whole words (or whole phrases).
const DICTIONARY: Record<string, string[]> = {
  'Atención al cliente': [
    'atencion al cliente', 'atencion a clientes', 'servicio al cliente', 'clientes',
    'cliente', 'whatsapp', 'pedidos', 'quejas',
  ],
  Inventario: ['inventario', 'inventarios', 'stock', 'almacen', 'existencias', 'mercancia'],
  Logística: [
    'logistica', 'entregas', 'entrega', 'rutas', 'ruta', 'envios', 'envio', 'distribucion',
    'paqueteria', 'reparto',
  ],
  Excel: ['excel', 'hojas de calculo', 'hoja de calculo', 'tablas dinamicas'],
  'Análisis de datos': [
    'analisis de datos', 'kpi', 'kpis', 'indicadores', 'metricas', 'power bi', 'dashboards',
    'reportes',
  ],
  Ventas: ['ventas', 'vender', 'vendo', 'vendedor', 'cotizaciones', 'cerrar ventas', 'comercial'],
  'Liderazgo de equipos': [
    'liderar', 'liderazgo', 'equipo de', 'personal a cargo', 'supervisar', 'supervision',
    'coordinar personal',
  ],
  Coordinación: ['coordinar', 'coordino', 'coordinacion', 'organizar', 'organizo', 'planear', 'planeacion'],
  'Compras y proveedores': ['compras', 'proveedores', 'proveedor', 'abastecimiento', 'negociacion', 'negociar'],
  Facturación: ['facturacion', 'facturas', 'factura', 'cfdi', 'cobranza', 'cobros'],
  'Redes sociales': ['redes sociales', 'instagram', 'facebook', 'tiktok', 'community manager', 'contenido'],
  'Manejo de caja': ['caja', 'cobrar', 'efectivo', 'corte de caja', 'punto de venta'],
  Contabilidad: ['contabilidad', 'contable', 'impuestos', 'conciliaciones', 'nomina'],
  'Control de calidad': ['calidad', 'inspeccion', 'auditoria', 'auditorias', 'normas iso', 'iso'],
  'Mejora de procesos': ['mejora continua', 'procesos', 'lean', 'optimizar', 'eficiencia'],
  'Comunicación escrita': ['redaccion', 'correos', 'documentacion', 'comunicacion escrita'],
  'ERP / SAP': ['sap', 'erp', 'oracle', 'odoo'],
  Inglés: ['ingles', 'english', 'bilingue'],
  'Gestión de proyectos': ['proyectos', 'cronograma', 'scrum', 'agile', 'gestion de proyectos'],
  'Manejo de vehículos': ['licencia de manejo', 'manejar', 'chofer', 'conducir'],
};

export const SKILL_NAMES = Object.keys(DICTIONARY);

export function normalizeText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9ñ]+/g, ' ')
    .trim();
}

const PATTERNS: [string, RegExp[]][] = Object.entries(DICTIONARY).map(([skill, terms]) => [
  skill,
  terms.map((term) => new RegExp(`(?:^| )${term}(?: |$)`)),
]);

export function extractSkills(text: string | null | undefined): string[] {
  if (!text) return [];
  const haystack = normalizeText(text);
  if (!haystack) return [];
  return PATTERNS.filter(([, patterns]) => patterns.some((p) => p.test(haystack))).map(
    ([skill]) => skill,
  );
}

export function aggregateDemand(vacancies: { skills: string[] | null }[]): Demand[] {
  const total = vacancies.length;
  const counts = new Map<string, number>();
  for (const vacancy of vacancies) {
    for (const skill of new Set(vacancy.skills ?? [])) {
      counts.set(skill, (counts.get(skill) ?? 0) + 1);
    }
  }
  return [...counts.entries()]
    .map(([skill, count]) => ({ skill, count, total }))
    .sort((a, b) => b.count - a.count || a.skill.localeCompare(b.skill));
}

export function matchProfile(studentSkills: string[], demand: Demand[]): Match {
  const owned = new Set(studentSkills);
  const matched = demand.filter((d) => owned.has(d.skill));
  const missing = demand.filter((d) => !owned.has(d.skill));
  const weight = demand.reduce((sum, d) => sum + d.count, 0);
  const covered = matched.reduce((sum, d) => sum + d.count, 0);
  return {
    coveragePct: weight === 0 ? 0 : Math.round((covered / weight) * 100),
    matched,
    missing,
  };
}
