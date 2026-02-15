import Title from "./TitleFragment.jsx";
import ToggleTheme from "./ToggleThemeFragment.jsx";

export default function Forbidden() {
  return (
      <div className="page-shell">
          <Title />
          <section className="card-panel compact">
              <h1 className="page-heading">403 - Forbidden</h1>
              <p className="page-subheading">You do not have permission to access this page.</p>
          </section>
          <div className="page-floating-actions">
              <ToggleTheme />
          </div>
      </div>
  )
}
