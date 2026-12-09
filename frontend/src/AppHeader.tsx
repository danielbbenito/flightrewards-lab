// Top of every page: "Skip to results" link, brand, the fictional-data badge, and who is logged in.
// email: the logged-in user's email, or null when logged out (then no Log out button).
export function AppHeader({ email, onLogout }: { email: string | null; onLogout: () => void }) {
  return (
    <>
      {/* Hidden until focused: the first Tab on the page offers a jump past the header and search form. */}
      <a className="skip-link" href="#results">Skip to results</a>
      <header className="app-header">
        <div className="container">
          <h1 className="brand"><span className="brand-mark" aria-hidden="true">✈</span>FlightRewards Lab</h1>
          <span className="header-badge">Fictional practice data</span>
          {email !== null && (
            <div className="header-user">
              <span>{email}</span>
              <button className="small" onClick={onLogout}>Log out</button>
            </div>
          )}
        </div>
      </header>
    </>
  );
}
