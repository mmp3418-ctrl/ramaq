import { Craftsmanship } from '../components/home/Craftsmanship'
import { FeaturedCollections } from '../components/home/FeaturedCollections'
import { Hero } from '../components/home/Hero'
import { HomeOffers } from '../components/home/HomeOffers'

export function Home() {
  return (
    <div className="home-shell">
      <Hero />
      <FeaturedCollections />
      <Craftsmanship />
      <HomeOffers />
    </div>
  )
}
