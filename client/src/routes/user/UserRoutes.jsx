import { Route } from "react-router-dom";

import ProtectedRoute from "../../components/auth/ProtectedRoute.jsx";
import DashboardLayout from "../../layouts/DashboardLayout.jsx";
import Dashboard from "../../pages/dashboard/Dashboard.jsx";
import Checkout from "../../pages/booking/Checkout.jsx";
import PaymentMethod from "../../pages/booking/PaymentMethod.jsx";
import PaymentResult from "../../pages/booking/PaymentResult.jsx";
import AddCoupon from "../../pages/coupon/AddCoupon.jsx";
import Coupon from "../../pages/coupon/Coupon.jsx";
import EditCoupon from "../../pages/coupon/EditCoupon.jsx";
import AddEvent from "../../pages/Event/AddEvent.jsx";
import EditEvent from "../../pages/Event/EditEvent.jsx";
import EventDetails from "../../pages/Event/Details.jsx";
import Explore from "../../pages/Explore/Explore.jsx";
import OrganizerDashboard from "../../pages/organizerdashboard/OrganizerDashboard.jsx";
import OrganizerApplication from "../../pages/home/OrganizerApplication.jsx";
import GlobalProfile from "../../pages/home/GlobalProfile.jsx";
import HomeEntry from "../../pages/home/HomeEntry.jsx";
import UserWallet from "../../pages/wallet/UserWallet.jsx";
import OrgainzerWallet from "../../pages/wallet/OrgainzerWallet.jsx";
import MyTickets from "../../pages/MyTickets/MyTickets.jsx";
import MyEvents from "../../pages/MyEvents/MyEvents.jsx";
import EventQRScanner from "../../pages/MyEvents/EventQRScanner.jsx";
import TicketVerification from "../../pages/MyEvents/TicketVerification.jsx";
import SubscriptionCheckout from "../../pages/subscription/SubscriptionCheckout.jsx";
import SubscriptionPaymentResult from "../../pages/subscription/SubscriptionPaymentResult.jsx";

export const userRoutes = [
  <Route key="home" path="/home" element={<HomeEntry />} />,
  (
    <Route key="user-protected" element={<ProtectedRoute />}>
      <Route element={<DashboardLayout />}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/booking/checkout/:eventId" element={<Checkout />} />
        <Route path="/booking/payment/:eventId" element={<PaymentMethod />} />
        <Route path="/booking/payment/success" element={<PaymentResult />} />
        <Route path="/booking/payment/cancelled" element={<PaymentResult />} />
        <Route path="/events" element={<Explore />} />
        <Route path="/events/add" element={<AddEvent />} />
        <Route path="/events/edit/:eventId" element={<EditEvent />} />
        <Route path="/events/:eventId" element={<EventDetails />} />
        <Route path="/coupons" element={<Coupon />} />
        <Route path="/coupons/add" element={<AddCoupon />} />
        <Route path="/coupons/edit/:couponId" element={<EditCoupon />} />
        <Route path="/organizer-dashboard" element={<OrganizerDashboard />} />
        <Route path="/profile" element={<GlobalProfile />} />
        <Route path="/my-tickets" element={<MyTickets />} />
        <Route path="/my-events" element={<MyEvents />} />
        <Route path="/my-events/scan/:eventId" element={<EventQRScanner />} />
        <Route path="/my-events/verify/:eventId" element={<TicketVerification />} />
        <Route path="/subscription/checkout" element={<SubscriptionCheckout />} />
        <Route path="/subscription/checkout/success" element={<SubscriptionPaymentResult />} />
        <Route path="/wallet" element={<UserWallet />} />
        <Route path="/organizer-wallet" element={<OrgainzerWallet />} />
        <Route path="/apply-organizer" element={<OrganizerApplication />} />
      </Route>
    </Route>
  ),
];


