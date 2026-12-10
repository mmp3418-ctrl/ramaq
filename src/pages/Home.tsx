import { BrandHighlights } from '../components/home/BrandHighlights'
import { Craftsmanship } from '../components/home/Craftsmanship'
import { FeaturedCollections } from '../components/home/FeaturedCollections'
import { Hero } from '../components/home/Hero'
import { HomeOffers } from '../components/home/HomeOffers'
import { LatestProducts } from '../components/home/LatestProducts'

export function Home() {
  return (
    <div className="home-shell">
      <Hero />
      <LatestProducts />
      <FeaturedCollections />
      <HomeOffers />
      <Craftsmanship />
      <BrandHighlights />
    </div>
  )
}
