import fs from 'node:fs/promises';
import sharp from 'sharp';
import {parse} from 'yaml';

// Build from the catalog's actual cover, including shared screenshots.
// Keep text inside the safe area even with the runner's fallback fonts.
export async function buildCaseSharing(manifest) {
  const png = {compressionLevel: 4};
  const render = (value, font, maxWidth, maxHeight, ink='#172338') => sharp({
    text: {
      text: '<span foreground="'+ink+'">'+value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')+'</span>',
      font, width:maxWidth, wrap:'word-char', rgba:true,
    },
  }).resize({width:maxWidth,height:maxHeight,fit:'inside',withoutEnlargement:true}).png(png).toBuffer();
  for (const lang of ['ru','en']) {
    const {projects}=parse(await fs.readFile('src/content/showcase/projects_'+lang+'.yaml','utf8'));
    const byline=await render(lang==='ru'?'Олег Тишин   /   Проекты':'Oleg Tishin   /   Work','sans bold 28',490,52,'#ad331d');
    for (const project of projects) {
      if (project.slug==='78-dosok') continue; // bespoke before/after card
      const media=project.media.find(m=>m.featured) ?? project.media[0];
      const image=manifest[media?.src];
      if (!image) throw new Error('Missing catalog cover: '+project.slug);
      const headline=await render(project.name,'sans bold 45',470,365);
      const cover=await fs.readFile('public'+image.cover);
      await sharp({create:{width:1200,height:630,channels:3,background:'#faf9f6'}})
        .composite([{input:byline,left:44,top:77},{input:headline,left:44,top:174},{input:cover,left:530,top:75}])
        .png(png).toFile('public/media/previews/share-'+project.slug+'-'+lang+'.png');
    }
  }
}
