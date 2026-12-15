import './App.css'
import Navbar from './components/Navbar'
import Home from './pages/Home'
import { BrowserRouter, Route, Routes } from 'react-router'
import Menu from './pages/Menu'
import Orders from './pages/Orders'
import Cart from './pages/Cart'
import Reservations from "./pages/Reservations"
import { CartProvider } from './context/CartContext'
import Register from './pages/Register'
import Login from './pages/Login'
import { AuthProvider } from './context/AuthContext'
import AdminOrders from './admin/AdminOrders'
import AdminMenu from './admin/AdminMenu'
import AdminReservations from './admin/AdminReservations'
import AdminDashboard from './admin/AdminDashboard'
import AdminRoute from './components/AdminRoute'
import Events from './pages/Events'
import AdminEvents from './admin/AdminEvents'
import Chatbot from './components/Chatbot'

function App() {


    return (
        <AuthProvider>
            <CartProvider>
                <BrowserRouter>
                    <Navbar />
                    <Routes>
                        <Route path="/" element={<Home />} />
                        <Route path="/menu" element={<Menu />} />
                        <Route path="/orders" element={<Orders />} />
                        <Route path="/cart" element={<Cart />} />
                        <Route path="/reservation" element={<Reservations />} />
                        <Route path="/events" element={<Events />} />
                        <Route path="/login" element={<Login />} />
                        <Route path="/register" element={<Register />} />
                        <Route path="/admin/orders" element={
                            <AdminRoute>
                                <AdminOrders />
                            </AdminRoute>
                        }
                        />

                        <Route path="/admin/menu" element={
                            <AdminRoute>
                                <AdminMenu />
                            </AdminRoute>
                        }
                        />

                        <Route path="/admin/reservations" element={
                            <AdminRoute>
                                <AdminReservations />
                            </AdminRoute>
                        }
                        />
                        <Route path="/admin" element={
                            <AdminRoute>
                                <AdminDashboard />
                            </AdminRoute>
                        }
                        />

                        <Route
                            path="/admin/events" element={
                                <AdminRoute>
                                    <AdminEvents />
                                </AdminRoute>
                            }
                        />
                    </Routes>
                    <Chatbot/>
                </BrowserRouter>
            </CartProvider>
        </AuthProvider>
    );
}

export default App
