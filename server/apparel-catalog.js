const sizes = ["S", "M", "L", "XL", "XXL"];

function productImage(name, label) {
  return {
    src: `Images/apparel/${name}.png`,
    previewSrc: `Images/optimized/apparel/${name}.jpg`,
    label
  };
}

const products = [
  {
    id: "freedom 1",
    name: "FREEDOM UNFILTERED - Jones Edition",
    description: "Defiance runs deep. Freedom runs deeper. Inspired by legendary American naval hero John Paul Jones, this flagship tee carries his fearless spirit and historic words on a bold, commanding back design. Crafted on the ultra-soft Next Level 6210 with a modern, flattering fit and premium DTF printing built for lasting impact. Never surrender. Live Unfiltered.",
    stripePriceId: "price_1UdJoFI1ucU6ficLNv2OpOsZ",
    previewPrice: 2999,
    currency: "usd",
    colors: ["Black"],
    sizes,
    images: [
      productImage("Freedom Unfiltered T-shirt in patriotic studio light", "Front"),
      productImage("Freedom Unfiltered shirt on dark patriotic backdrop", "Back"),
      productImage("Freedom Unfiltered T-Shirt Studio Portrait (1)", "On model, front"),
      productImage("Freedom Unfiltered Black T-Shirt Portrait", "On model, back"),
      productImage("Freedom eagle shirt back print", "Alternate front"),
      productImage("Freedom Unfiltered Eagle T-Shirt Showcase", "Alternate back"),
      productImage("Freedom Unfiltered four-model apparel showcase", "Alternate back")
    ]
  },
  {
    id: "freedom 2",
    name: "FREEDOM UNFILTERED - Henry Edition",
    description: "Liberty isn't given. It's defended. Inspired by founding patriot Patrick Henry, this statement tee carries his revolutionary spirit and timeless words on a bold, powerful back design. Crafted on the ultra-soft Next Level 6210 with a modern, flattering fit and premium DTF printing built for lasting impact. Stand for freedom. Live Unfiltered.",
    stripePriceId: "price_1UdJpQI1ucU6ficLQKwj9UYD",
    previewPrice: 2999,
    currency: "usd",
    colors: ["Black"],
    sizes,
    images: [
      productImage("Freedom Unfiltered T-shirt in patriotic studio light", "Front"),
      productImage("Black Freedom Unfiltered shirt, patriotic studio backdrop", "Back"),
      productImage("Freedom Unfiltered T-Shirt Studio Portrait (1)", "On model, front"),
      productImage("Freedom Unfiltered Black T-Shirt Portrait", "On model, back"),
      productImage("Freedom Eagle Graphic T-Shirt", "Alternate front"),
      productImage("Freedom_Unfiltered_Woman_Back_Product_1312x1199_Close_Crop", "Alternate back"),
      productImage("Freedom Unfiltered four-model apparel showcase", "Alternate back")
    ]
  }
];

function validateCart(items) {
  if (!Array.isArray(items) || items.length === 0 || items.length > 100) {
    throw new Error("The cart must contain between 1 and 100 items.");
  }
  const seen = new Set();
  return items.map((item) => {
    if (!item || typeof item !== "object") throw new Error("Invalid cart item.");
    const product = products.find((entry) => entry.id === item.id);
    if (!product || !product.sizes.includes(item.size) || !product.colors.includes(item.color) ||
        !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 20) {
      throw new Error("Invalid product, size, color, or quantity.");
    }
    const key = JSON.stringify([item.id, item.size, item.color]);
    if (seen.has(key)) throw new Error("Duplicate cart variants are not allowed.");
    seen.add(key);
    return { product, size: item.size, color: item.color, quantity: item.quantity };
  });
}

module.exports = { products, validateCart };
