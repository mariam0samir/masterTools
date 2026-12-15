import { StrictMode, Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { LangProvider } from './lib/i18n'
import { ThemeProvider } from './lib/theme'
import { ContentProvider, CartProvider } from './lib/store'
import Layout from './components/Layout'
import Home from './pages/Home'
const Shop = lazy(() => import('./pages/Shop'))
const Product = lazy(() => import('./pages/Product'))
const Checkout = lazy(() => import('./pages/Checkout'))
const Contact = lazy(() => import('./pages/Contact'))
const Offers = lazy(() => import('./pages/Offers'))
const NotFound = lazy(() => import('./pages/NotFound'))
import './styles/site.css'
import './styles/extra.css'
import './styles/dark.css'
import './styles/eshop.css'
import './styles/cards.css'
import './styles/fit.css'

// لوحة التحكم بتتحمّل لوحدها عشان ما تتقّلش الموقع
const AdminApp = lazy(() => import('./admin/AdminApp'))

// الصفحات التانية بتتحمّل لما الزائر يفتحها بس
const Lz = ({ c: C }) => <Suspense fallback={<div className="page-wait" />}><C /></Suspense>

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <ThemeProvider>
      <ContentProvider>
        <LangProvider>
          <CartProvider>
            <Routes>
              <Route path="/admin/*" element={<Suspense fallback={<div className="loading" />}><AdminApp /></Suspense>} />
              <Route element={<Layout />}>
                <Route index element={<Home />} />
                <Route path="shop" element={<Lz c={Shop} />} />
                <Route path="p/:slug" element={<Lz c={Product} />} />
                <Route path="checkout" element={<Lz c={Checkout} />} />
                <Route path="contact" element={<Lz c={Contact} />} />
                <Route path="offers" element={<Lz c={Offers} />} />
                <Route path="*" element={<Lz c={NotFound} />} />
              </Route>
            </Routes>
          </CartProvider>
        </LangProvider>
      </ContentProvider>
      </ThemeProvider>
    </BrowserRouter>
  </StrictMode>,
)
