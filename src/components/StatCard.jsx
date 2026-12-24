
function StatCard({ title, value, icon }) {
    return (
        <div className="stat-card">
            <div className="stat-card-info">
                <p>{title}</p>
                <h2>{value}</h2>
            </div>

            <div className="stat-card-icon">
                {icon}
            </div>
        </div>
    );
}

export default StatCard;
