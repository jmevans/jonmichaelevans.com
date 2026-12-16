import fs from 'node:fs'
import { dirname } from 'node:path'

const escapeHTML = (text) => text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')

// A crawler gets the document before any chapter, WebGL or client-side script runs.
export function renderPage(template, site, { hosted, asset }) {
  const home = site.pages.find(page => page.id === 'home')
  const { author, origin, profile, preview } = site
  const url = new URL(origin)
  if (url.protocol !== 'https:' || url.href !== url.origin + '/' || url.username || url.password)
    throw Error('Set site.origin to the public HTTPS origin without a path')
  if (home?.visibility !== 'public' || !home.title?.trim() || !home.description?.trim() || !author?.trim())
    throw Error('Check the author and the public Home title and description')
  if (!/^[a-z0-9-]+\.jpg$/.test(preview.image) || !preview.alt?.trim())
    throw Error('Use a named JPEG and a description for site.preview')
  if (new URL(profile).protocol !== 'https:') throw Error('Use an HTTPS profile link')

  const image = new URL(preview.image, url).href
  const title = home.title + ' · ' + author
  const fields = {
    author, title, image, profile, url: url.href, description: home.description,
    alt: preview.alt, series: site.series, lead: home.lead,
    robots: hosted ? 'index, follow, max-image-preview:large' : 'noindex',
    cover: asset('brand/' + preview.image, 'image/jpeg'),
  }
  const page = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    url: url.href,
    name: title,
    description: home.description,
    primaryImageOfPage: { '@type': 'ImageObject', url: image, width: 1200, height: 630 },
    author: { '@type': 'Person', name: author, sameAs: profile },
  }
  const icons = hosted
    ? [
        `<link rel="icon" href="${asset('brand/favicon.ico')}" sizes="16x16 32x32 48x48">`,
        `<link rel="icon" href="${asset('brand/favicon-96.png')}" type="image/png" sizes="96x96">`,
        `<link rel="icon" href="${asset('brand/favicon.svg')}" type="image/svg+xml" sizes="any">`,
        `<link rel="apple-touch-icon" href="${asset('brand/apple-touch-icon.png')}" sizes="180x180">`,
      ].join('\n')
    : '<link rel="icon" type="image/png" sizes="96x96" href="' + asset('brand/favicon-96.png', 'image/png') + '">'
  return template
    .replace('<!--ICONS-->', () => icons)
    .replace(/\{\{(\w+)\}\}/g, (_, key) => escapeHTML(fields[key]))
    .replace('/*SCHEMA*/', () => JSON.stringify(page).replaceAll('<', '\\u003c'))
}

// Publish just the files referenced by the build. Keep standard icon URLs at the domain root.
export function publicAsset(file) {
  const path = file.startsWith('brand/') ? file.replace('brand/', '/') : '/assets/' + file
  const target = 'dist/site' + path
  fs.mkdirSync(dirname(target), { recursive: true })
  fs.copyFileSync('assets/' + file, target)
  return path
}
