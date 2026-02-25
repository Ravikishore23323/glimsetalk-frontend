import '../../styles/Dashboard.css';

const TopBar = ({ user, onLogout }) => {
  const getInitials = (name) => {
    return name?.split(' ').map(n => n[0]).join('').toUpperCase() || 'U';
  };

  return (
    <div className="topbar">
      <div className="topbar-left">
        <h1 className="app-title">GlimTalk</h1>
      </div>
      <div className="topbar-right">
        <div className="user-info">
          <div className="user-avatar">
            {user?.avatar ? (
              <img src={user.avatar} alt={user.name} className="avatar-image" />
            ) : (
              getInitials(user?.name)
            )}
          </div>
          <div className="user-details">
            <span className="user-name">{user?.name || 'User'}</span>
            {user?.provider && (
              <span className="user-provider">via {user.provider}</span>
            )}
          </div>
          <button className="logout-btn" onClick={onLogout}>
            Logout
          </button>
        </div>
      </div>
    </div>
  );
};

export default TopBar;
