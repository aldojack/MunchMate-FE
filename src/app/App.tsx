import { BrowserRouter as Router, Route, Routes } from "react-router";

import RequireAuth from "@/features/auth/components/RequireAuth";
import RequireSignedOut from "@/features/auth/components/RequireSignedOut";
import ForgotPassword from "@/features/auth/pages/ForgotPassword";
import Login from "@/features/auth/pages/Login";
import ResetPassword from "@/features/auth/pages/ResetPassword";
import SignUp from "@/features/auth/pages/SignUp";
import Home from "@/features/home/pages/Home";
import RequireHousehold from "@/features/household/components/RequireHousehold";
import AcceptInvite from "@/features/household/pages/AcceptInvite";
import Household from "@/features/household/pages/Household";
import Planner from "@/features/planner/pages/Planner";
import AddRecipeForm from "@/features/recipes/components/AddRecipeForm/AddRecipeForm";
import Recipes from "@/features/recipes/pages/FilterRecipes";
import Recipe from "@/features/recipes/pages/Recipe";

import AuthLayout from "./AuthLayout";
import Header from "./Header/Header";
import Layout from "./Layout";
import NotFound from "./NotFound";
import AppProviders from "./providers/AppProviders";

function App() {
  return (
    <AppProviders>
      <Router>
        <Routes>
          <Route element={<AuthLayout />}>
            <Route element={<RequireSignedOut />}>
              <Route path="/sign-in" element={<Login />} />
              <Route path="/sign-up" element={<SignUp />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
            </Route>
            <Route path="/reset-password" element={<ResetPassword />} />
          </Route>
          <Route element={<RequireAuth />}>
            <Route element={<AuthLayout showPageLinks={false} />}>
              <Route path="/invite/:token" element={<AcceptInvite />} />
            </Route>
            <Route
              element={
                <RequireHousehold header={<Header showPageLinks={false} />} />
              }
            >
              <Route element={<Layout />}>
                <Route path="/" element={<Home />} />
                <Route path="/recipes" element={<Recipes />} />
                <Route path="/recipes/add" element={<AddRecipeForm />} />
                <Route path="/recipe/:recipeId" element={<Recipe />} />
                <Route path="/planner" element={<Planner />} />
                <Route path="/household" element={<Household />} />
                <Route path="*" element={<NotFound />} />
              </Route>
            </Route>
          </Route>
        </Routes>
      </Router>
    </AppProviders>
  );
}

export default App;
