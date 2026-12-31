import { Route, Routes } from "react-router-dom";

import { RequireAdmin } from "./auth";
import { Assistant } from "./pages/Assistant";
import { Shell } from "./components/Shell";
import { Categories } from "./pages/Categories";
import { Content } from "./pages/Content";
import { Dashboard } from "./pages/Dashboard";
import { Login } from "./pages/Login";
import { Notifications } from "./pages/Notifications";
import { Orders } from "./pages/Orders";
import { Products } from "./pages/Products";

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<RequireAdmin />}>
        <Route element={<Shell />}>
          <Route index element={<Dashboard />} />
          <Route path="orders" element={<Orders />} />
          <Route path="notifications" element={<Notifications />} />
          <Route path="products" element={<Products />} />
          <Route path="categories" element={<Categories />} />
          <Route path="content" element={<Content />} />
          <Route path="assistant" element={<Assistant />} />
        </Route>
      </Route>
      <Route path="*" element={<Login />} />
    </Routes>
  );
}
