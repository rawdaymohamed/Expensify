import { useEffect } from "react";
import { Navigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { signedOut } from "../features/auth/authSlice.js";
import { watchSessionExpiration } from "../features/auth/session.js";

const ProtectedRoute = ({ children }) => {
  const token = useSelector((state) => state.auth.token);
  const dispatch = useDispatch();

  useEffect(() => {
    if (!token) return;
    return watchSessionExpiration(token, () => dispatch(signedOut()));
  }, [token, dispatch]);

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

export default ProtectedRoute;
