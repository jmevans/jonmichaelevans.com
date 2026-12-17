import books from '../../content/books.json'
import { assets } from '../content'
import { action, el, icon } from '../controls'

type Book = (typeof books)[number]

function cover(book: Book) {
  const img = el('img', '', 'book-cover')
  img.src = assets.covers[book.cover]
  img.alt = ''
  img.loading = 'lazy'
  img.decoding = 'async'
  img.width = 46
  img.height = 69
  return img
}

function searchable(text: string) {
  return text.normalize('NFD').toLowerCase().replace(/[\p{M}’'*.]/gu, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
}

function bookRow(book: Book) {
  const item = el('li')
  const info = el('span', '', 'book-info')
  info.append(el('strong', book.title), el('span', book.author))
  if (book.genres.length) info.append(el('small', book.genres.join(' · ')))
  if (!book.rating) {
    item.className = 'book-line'
    item.append(cover(book), info, el('span', 'To read', 'book-status'))
    return item
  }

  const details = el('details')
  const row = el('summary', '', 'book-line')
  const rating = el('span', `${book.rating} / 5`, 'book-rating')
  rating.prepend(el('span', 'My rating: ', 'sr'))
  row.append(cover(book), info, rating, icon('arrow-down'))
  details.append(row)
  if (book.narrator) details.append(el('p', 'Narrated by ' + book.narrator, 'meta'))
  if (book.listedAs) details.append(el('p', `Likely match by author. Listed in my notes as “${book.listedAs}”.`, 'meta'))
  if (book.note) {
    details.append(el('h2', 'My notes'))
    for (const paragraph of book.note.split('\n\n')) details.append(el('p', paragraph))
  }
  if (book.summary && book.source) {
    const source = el('a', 'Book source', 'resource-link')
    source.href = book.source
    source.target = '_blank'
    source.rel = 'noopener noreferrer'
    source.append(icon('arrow-up-right'), el('span', ' (opens in a new tab)', 'sr'))
    details.append(el('h2', 'AI-assisted summary'), el('p', book.summary), source)
  }
  item.append(details)
  return item
}

export function bookshelf() {
  const root = el('div', '', 'bookshelf')
  const tools = el('div', '', 'shelf-tools')
  const views = el('div', '', 'shelf-views')
  views.setAttribute('role', 'group')
  views.ariaLabel = 'Reading status'
  const filters = el('div', '', 'shelf-filters')
  const search = el('input')
  search.type = 'search'
  search.placeholder = 'Search title or author'
  search.ariaLabel = search.placeholder
  const genre = el('select')
  genre.ariaLabel = 'Genre'
  genre.add(new Option('All genres', ''))
  const rating = el('select')
  rating.ariaLabel = 'My rating'
  rating.add(new Option('All ratings', ''))
  const count = el('span')
  count.setAttribute('role', 'status')
  const reset = el('button', 'Clear filters')
  const results = el('div', '', 'shelf-results')
  results.append(count, reset)
  const list = el('ul', '', 'book-list')
  const genres = new Set<string>()
  const ratings = new Set<number>()
  let finished = 0
  const rows = books.map(book => {
    for (const name of book.genres) genres.add(name)
    if (book.rating) {
      finished++
      ratings.add(book.rating)
    }
    const terms = searchable([book.title, book.author, book.narrator, book.listedAs].join(' '))
    return { book, terms, item: bookRow(book) }
  })
  rows.sort((a, b) => (b.book.rating ?? 0) - (a.book.rating ?? 0) || a.book.title.localeCompare(b.book.title, 'en'))
  for (const row of rows) list.append(row.item)
  for (const name of [...genres].sort()) genre.add(new Option(name))
  for (const value of [...ratings].sort((a, b) => b - a)) rating.add(new Option(`${value} / 5`, String(value)))

  const shelves = { Finished: finished, 'To read': books.length - finished, All: books.length }
  let shelf = 'Finished'
  function update() {
    const query = searchable(search.value)
    const score = Number(rating.value)
    const subject = genre.value
    let matches = 0
    for (const { book, terms, item } of rows) {
      const visible = (shelf === 'All' || !!book.rating === (shelf === 'Finished')) &&
        (!score || score === book.rating) && (!subject || book.genres.includes(subject)) && terms.includes(query)
      if (item.hidden === visible) item.hidden = !visible
      if (visible) matches++
    }
    const order = shelf === 'To read' ? 'A–Z' : 'Highest rated first'
    count.textContent = matches ? `${matches} ${matches === 1 ? 'book' : 'books'} · ${order}` : 'No matching books'
    reset.hidden = !(query || score || subject)
    if (root.isConnected && root.getBoundingClientRect().top < tools.getBoundingClientRect().top)
      root.scrollIntoView({ block: 'start' })
  }
  for (const [name, total] of Object.entries(shelves)) {
    const button = el('button', name + ' ')
    button.append(el('span', String(total)))
    button.ariaPressed = String(name === shelf)
    button.onclick = () => {
      views.querySelector('[aria-pressed="true"]')!.ariaPressed = 'false'
      button.ariaPressed = 'true'
      shelf = name
      rating.disabled = shelf === 'To read'
      if (rating.disabled) rating.value = ''
      update()
    }
    views.append(button)
  }
  reset.onclick = () => {
    search.value = genre.value = rating.value = ''
    search.focus()
    update()
  }
  const chapters = action('engineering-chapters', 'Engineering chapters', 'shelf-chapters')
  chapters.append(icon('arrow-right'))
  views.append(chapters)
  filters.append(search, genre, rating)
  filters.oninput = update
  tools.append(views, filters, results)
  root.append(tools, list)
  update()
  return root
}
