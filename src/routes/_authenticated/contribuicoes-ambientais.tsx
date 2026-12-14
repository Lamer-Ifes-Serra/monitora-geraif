import { createFileRoute } from '@tanstack/react-router';
import Page from '@/features/EnvironmentalContributions';
export const Route = createFileRoute('/_authenticated/contribuicoes-ambientais')({
  head: () => ({ meta: [{title:'Contribuições ambientais — GERAIF'},{name:'description',content:'Equivalências ambientais estimadas da geração fotovoltaica.'},{property:'og:title',content:'Contribuições ambientais — GERAIF'},{property:'og:description',content:'Energia renovável e estimativas de emissões evitadas.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}] }),
  component: Page,
});