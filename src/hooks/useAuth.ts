// Re-export useAuth from AuthContext for better TypeScript support
export { useAuth } from '../contexts/AuthContext';
export type { AuthContextType, User, SSOUserData } from '../contexts/AuthContext.d';
