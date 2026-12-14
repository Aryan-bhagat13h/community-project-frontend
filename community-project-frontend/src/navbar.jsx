import { Fragment } from "react";
import { Link, NavLink } from "react-router-dom";
import logo from "./assets/logo.png";

const PUBLIC_LINKS = [
  { to: "/", label: "Home", end: true },
  { to: "/problems", label: "Explore Problems" },
  { to: "/projects", label: "Projects" },
  { to: "/about", label: "About" },
];

function NavBar() {
  return (
    <Fragment>
      <Link to="/" className="public-brand-link">
        <img src={logo} height={36} width={36} alt="SolveSphere logo" />
        <span>SolveSphere</span>
      </Link>
      <nav className="public-nav-links" aria-label="Main navigation">
        {PUBLIC_LINKS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              `public-nav-pill ${isActive ? "is-active" : ""}`
            }
          >
            {item.label}
          </NavLink>
        ))}
      </nav>
    </Fragment>
  );
}

export { NavBar };