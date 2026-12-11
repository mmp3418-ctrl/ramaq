import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Layout } from './components/layout/Layout'
import { StoreGate } from './components/StoreGate'
import { CartProvider } from './context/CartContext'
import { LocaleProvider } from './context/LocaleContext'
import { LoyaltyProvider } from './context/LoyaltyContext'
import { StoreProvider } from './context/StoreContext'
import { ThemeProvider } from './context/ThemeContext'
import { About } from './pages/About'
import { Cart } from './pages/Cart'
import { Contact } from './pages/Contact'
import { Home } from './pages/Home'
import { OrderStatus } from './pages/OrderStatus'
import { Products } from './pages/Products'

export default function App() {
  return (
    <ThemeProvider>
      <LocaleProvider>
        <StoreProvider>
          <StoreGate>
            <LoyaltyProvider>
              <CartProvider>
                <BrowserRouter>
                  <Routes>
                    <Route element={<Layout />}>
                      <Route index element={<Home />} />
                      <Route path="products" element={<Products />} />
                      <Route path="about" element={<About />} />
                      <Route path="contact" element={<Contact />} />
                      <Route path="cart" element={<Cart />} />
                      <Route path="order-status" element={<OrderStatus />} />
                      <Route path="*" element={<Navigate to="/" replace />} />
                    </Route>
                  </Routes>
                </BrowserRouter>
              </CartProvider>
            </LoyaltyProvider>
          </StoreGate>
        </StoreProvider>
      </LocaleProvider>
    </ThemeProvider>
  )
}
