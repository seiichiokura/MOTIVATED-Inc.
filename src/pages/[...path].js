import { isContentPage, publicFiles, readPublicFile } from '../../scripts/site-output.mjs';

export const prerender = true;

export function getStaticPaths() {
  return publicFiles.filter(file => !isContentPage(file)).map(file => ({ params: { path: file }, props: { file } }));
}

// Keep directory indexes at literal /index.html paths instead of Astro's file-format aliases.
export async function GET({ props }) {
  const bytes = await readPublicFile(props.file);
  return new Response(new Uint8Array(bytes));
}
