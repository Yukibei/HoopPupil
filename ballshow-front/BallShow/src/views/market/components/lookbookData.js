const asset = name => `https://reel-ref-try-the-look.vercel.app/assets/${name}`

export const looks = [
  { name: 'The City Edit', image: 'model-1', description: 'A charcoal knit and easy denim.', products: ['tatum-5-orbit-copy', 'tshirt', 'sweatshirt'] },
  { name: 'Gallery Opening', image: 'model-5', description: 'A clean white tee and relaxed denim.', products: ['tatum-5-orbit', 'hoodie-black', 'tshirt'] },
  { name: 'Gallery Opening', image: 'model-4', description: 'Olive knitwear. A grounded palette.', products: ['sweatshirt-plus', 'tatum-5-orbit', 'tshirt'] },
  { name: 'Studio Day', image: 'model-6', description: 'Black, white and laid-back denim.', products: ['hoodie-black', 'tatum-5-orbit-copy', 'tshirt'] },
  { name: 'Studio Day', image: 'model-3', description: 'Burgundy layers. A tailored perspective.', products: ['sweatshirt', 'tatum-5-orbit', 'tshirt'] },
  { name: 'Studio Day', image: 'model-2', description: 'A grey crew and your favourite denim.', products: ['hoodie', 'air-jordan-12-retro-copy', 'tshirt'] }
].map((look, index) => ({
  ...look,
  index,
  model: asset(`${look.image}-640.webp`),
  modelLarge: asset(`original-look-${look.image.slice(-1)}.webp`)
}))

const definitions = [
  ['tatum-5-orbit-copy', 'Air Jordan 12 Retro', 'Nikey | Password: 1', 149, 'Shoe size', ['40', '41', '42', '43', '44', '45', '46'], 'source-tatum-5-orbit-copy.webp', 'tatum-5-orbit-copy'],
  ['tshirt', 'Tshirt', 'Nike', 199, 'Size', ['S', 'L', 'M', 'XL'], 'source-tshirt.webp', 'tshirt'],
  ['sweatshirt', 'Sweatshirt', 'Nike', 199, 'Size', ['S', 'L', 'M', 'XL'], 'source-sweatshirt.webp', 'sweatshirt'],
  ['tatum-5-orbit', 'Tatum 5 Orbit', 'Nikey | Password: 1', 149, 'Shoe size', ['40', '41', '42', '43', '44', '45', '46'], 'source-tatum-5-orbit.webp', 'tatum-5-orbit'],
  ['hoodie-black', 'Hoodie Black', 'Nike', 199, 'Size', ['S', 'L', 'M', 'XL'], 'source-hoodie-black.webp', 'hoodie-black'],
  ['sweatshirt-plus', 'Sweatshirt Plus', 'Nike', 199, 'Size', ['S', 'L', 'M', 'XL'], 'source-sweatshirt-plus.webp', 'sweatshirt-plus'],
  ['hoodie', 'Hoodie', 'Nike', 199, 'Size', ['S', 'L', 'M', 'XL'], 'source-hoodie.webp', 'hoodie'],
  ['air-jordan-12-retro-copy', 'Luka 5', 'Nikey | Password: 1', 149, 'Shoe size', ['40', '41', '42', '43', '44', '45', '46'], 'source-air-jordan-12-retro-copy.webp', 'air-jordan-12-retro-copy']
]

export const products = Object.fromEntries(definitions.map(([id, name, vendor, price, option, sizes, image, slug], index) => [
  id,
  { id, name, vendor, price, option, sizes, image: asset(image), url: `https://nike-makknzjs.myshopify.com/products/${slug}`, index }
]))
