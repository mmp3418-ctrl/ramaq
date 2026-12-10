import { useCallback, useState } from 'react'
import { BestSellers } from '../components/home/BestSellers'
import { Craftsmanship } from '../components/home/Craftsmanship'
import { FeaturedCollections } from '../components/home/FeaturedCollections'
import { GiftNewsletter } from '../components/home/GiftNewsletter'
import { Hero } from '../components/home/Hero'
import { HomeOffers } from '../components/home/HomeOffers'
import { ProductModal } from '../components/product/ProductModal'
import type { Product } from '../types'

export function Home() {
  const [selected, setSelected] = useState<Product | null>(null)
  const open = useCallback((p: Product) => setSelected(p), [])
  const close = useCallback(() => setSelected(null), [])

  return (
    <>
      <Hero />
      <FeaturedCollections />
      <BestSellers onOpenProduct={open} />
      <Craftsmanship />
      <HomeOffers />
      <GiftNewsletter />
      <ProductModal product={selected} onClose={close} />
    </>
  )
}
