import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { BarChart3, CalendarDays, Gift, LayoutDashboard, LogOut, Menu, Moon, Shield, Sparkles, Sun, Trophy, UserRound, X } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';

const userLinks = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/leaderboard', label: 'Leaderboard', icon: Trophy },
  { to: '/book', label: 'Book Pickup', icon: CalendarDays },
  { to: '/track', label: 'Track', icon: BarChart3 },
  { to: '/rewards', label: 'Rewards', icon: Gift },
  { to: '/profile', label: 'Profile', icon: UserRound }
];

export function Layout() {
  const { user, isAdmin, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const links = isAdmin ? [...userLinks, { to: '/admin', label: 'Admin', icon: Shield }] : userLinks;

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="app-shell">
      <header className="topbar glass">
        <Link to="/" className="brand">
          <span className="brand-mark"><Sparkles size={18} /></span>
          <span>Trash2Cash</span>
        </Link>

        <nav className={`nav-links ${open ? 'open' : ''}`}>
          <NavLink to="/" onClick={() => setOpen(false)}>Home</NavLink>
          <NavLink to="/plans" onClick={() => setOpen(false)}>Plans</NavLink>
          {user && links.map((link) => {
            const Icon = link.icon;
            return (
              <NavLink key={link.to} to={link.to} onClick={() => setOpen(false)}>
                <Icon size={16} />
                {link.label}
              </NavLink>
            );
          })}
        </nav>

        <div className="top-actions">
          <button className="icon-btn" onClick={toggleTheme} aria-label="Toggle theme">
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          {user ? (
            <>
              <Link className="ghost-btn" to={isAdmin ? '/admin' : '/dashboard'}>Dashboard</Link>
              <Link className="ghost-btn" to="/profile">Profile</Link>
              <button className="ghost-btn" onClick={handleLogout}><LogOut size={16} /> Logout</button>
            </>
          ) : (
            <>
              <Link className="ghost-btn" to="/login">Sign In</Link>
              <Link className="primary-btn small" to="/register">Sign Up</Link>
            </>
          )}
          <button className="icon-btn mobile-only" onClick={() => setOpen((value) => !value)} aria-label="Open menu">
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </header>
      <main>
        <Outlet />
      </main>
    </div>
  );
}
