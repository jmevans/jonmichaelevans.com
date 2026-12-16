import resume from '../../content/resume.json'
import { assets } from '../content'
import { action, el, icon } from '../controls'

type Group = (typeof resume.sections)[number]

function experience(group: Group, heading: HTMLHeadingElement) {
  const section = el('section')
  section.setAttribute('aria-labelledby', heading.id)
  section.append(heading, el('p', group.heading, 'portfolio-heading'), el('p', group.intro, 'portfolio-intro'))
  for (const story of group.stories) {
    section.append(el('h3', story.title))
    for (const paragraph of story.paragraphs) section.append(el('p', paragraph))
  }
  if (group.path?.length) {
    section.append(el('h3', 'Background'))
    for (const paragraph of group.path) section.append(el('p', paragraph))
  }
  const links = el('nav', '', 'portfolio-links')
  links.setAttribute('aria-label', 'Related stories for ' + group.title)
  for (const { to, text } of group.links) {
    const link = action(to, text)
    link.append(icon('arrow-right'))
    links.append(link)
  }
  section.append(el('div', 'Related stories', 'portfolio-label'), links)
  return section
}

export function resumeContent(title: HTMLHeadingElement) {
  const root = el('div', '', 'resume-content')
  const meta = el('div', resume.location, 'resume-location')
  const profile = action('profile', 'LinkedIn', 'resume-profile')
  profile.append(icon('arrow-up-right'), el('span', ' (opens in a new tab)', 'sr'))
  meta.append(profile)
  const tools = el('div', '', 'resume-tools')
  const download = el('a', 'Download PDF', 'resume-download')
  download.href = assets.resumePdf
  download.download = 'Jon-Michael-Evans-Portfolio.pdf'
  download.prepend(icon('arrow-down'))
  const menu = el('select')
  menu.setAttribute('aria-label', 'Jump to portfolio section')
  menu.add(new Option('Sections', ''))
  menu.options[0].disabled = true
  menu.add(new Option('Overview', 'overview'))
  tools.append(menu, download)
  root.append(el('p', resume.headline, 'resume-headline'), meta, tools, el('p', resume.summary, 'resume-summary'))
  title.tabIndex = -1
  const headings = new Map<string, HTMLHeadingElement>([['overview', title]])
  for (const group of resume.sections) {
    const heading = el('h2', group.title)
    heading.id = 'resume-' + group.id
    heading.tabIndex = -1
    headings.set(group.id, heading)
    menu.add(new Option(group.title, group.id))
    root.append(experience(group, heading))
  }
  menu.onchange = () => {
    const target = headings.get(menu.value)
    menu.value = ''
    if (target) {
      target.focus({ preventScroll: true })
      target.scrollIntoView({ block: 'start' })
    }
  }
  return root
}
