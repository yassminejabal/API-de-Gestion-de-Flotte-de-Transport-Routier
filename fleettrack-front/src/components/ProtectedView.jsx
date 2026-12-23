import { Navigate } from "react-router-dom";

export default function ProtectedView({ session, roles, children }) {
  if (!session) {
    return <Navigate to="/login" replace />;
  }

  if (roles && !roles.includes(session.user.role)) {
    const home = session.user.role === "ADMIN" ? "/admin" : "/driver";
    return <Navigate to={home} replace />;
  }

  return children;
}
