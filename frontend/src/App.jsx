import React, { useState, useEffect } from 'react';
import LoginPage from './pages/LoginPage';
import AdminApp from './pages/AdminApp';
import DoctorApp from './pages/DoctorApp';

export default function App() {
  const [currentUser, setCurrentUser] = useState(() => {
    const saved = localStorage.getItem('hospitaldocai_user');
    return saved ? JSON.parse(saved) : null;
  });

  const handleLoginSuccess = (user) => {
    setCurrentUser(user);
    localStorage.setItem('hospitaldocai_user', JSON.stringify(user));
  };

  const handleLogout = () => {
    localStorage.removeItem('hospitaldocai_user');
    setCurrentUser(null);
  };

  if (!currentUser) {
    return <LoginPage onLoginSuccess={handleLoginSuccess} />;
  }

  if (currentUser.role === 'doctor') {
    return <DoctorApp currentUser={currentUser} onLogout={handleLogout} />;
  }

  return <AdminApp currentUser={currentUser} onLogout={handleLogout} />;
}
