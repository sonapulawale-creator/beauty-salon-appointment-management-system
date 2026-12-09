import React, { useEffect, useMemo, useState } from "react";
import "./App.css";

const API = "http://localhost:8080/api";

const fallbackServices = [
  { id: 1, name: "Haircut", price: 500, duration: 45, icon: "✂️", description: "A fresh style made just for you." },
  { id: 2, name: "Facial", price: 1200, duration: 60, icon: "✨", description: "A refreshing glow for your skin." },
  { id: 3, name: "Manicure", price: 600, duration: 40, icon: "💅", description: "Beautifully polished, perfectly cared for." },
  { id: 4, name: "Hair Coloring", price: 2000, duration: 90, icon: "🎨", description: "Find your perfect shade." },
  { id: 5, name: "Pedicure", price: 800, duration: 45, icon: "🌸", description: "A little luxury from heel to toe." },
  { id: 6, name: "Hair Spa", price: 1500, duration: 60, icon: "🧖‍♀️", description: "Nourishing care for healthy hair." }
];

const fallbackStylists = [
  { id: 1, name: "Priya Sharma", specialization: "Hair Stylist", experience: "5 Years", icon: "👩🏻" },
  { id: 2, name: "Anjali Patil", specialization: "Skin Expert", experience: "4 Years", icon: "👩🏼" },
  { id: 3, name: "Sneha Desai", specialization: "Nail Artist", experience: "3 Years", icon: "👩🏻‍🦰" }
];

const emptyBooking = {
  customerName: "",
  phone: "",
  serviceId: "1",
  stylistId: "1",
  appointmentDate: "",
  appointmentTime: "",
  paymentMethod: "CASH"
};

function App() {
  const [activeTab, setActiveTab] = useState("Home");
  const [services, setServices] = useState(fallbackServices);
  const [stylists, setStylists] = useState(fallbackStylists);
  const [appointments, setAppointments] = useState([]);
  const [showBooking, setShowBooking] = useState(false);
  const [booking, setBooking] = useState(emptyBooking);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [apiConnected, setApiConnected] = useState(false);

  const today = new Date().toLocaleDateString("en-CA");

  const loadData = async () => {
    try {
      const [serviceRes, stylistRes, appointmentRes] = await Promise.all([
        fetch(`${API}/services`),
        fetch(`${API}/stylists`),
        fetch(`${API}/appointments`)
      ]);

      if (!serviceRes.ok || !stylistRes.ok || !appointmentRes.ok) {
        throw new Error("Backend is not responding");
      }

      const [serviceData, stylistData, appointmentData] = await Promise.all([
        serviceRes.json(),
        stylistRes.json(),
        appointmentRes.json()
      ]);

      setServices(serviceData);
      setStylists(stylistData);
      setAppointments(appointmentData);
      setApiConnected(true);
    } catch (error) {
      setApiConnected(false);
      setMessage("Backend not connected. Start your Spring Boot server to load live data.");
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const selectedService = services.find(
    (service) => String(service.id) === String(booking.serviceId)
  );

  const stats = useMemo(() => ({
    total: appointments.length,
    confirmed: appointments.filter((a) => a.status === "Confirmed" || a.status === "Pending").length,
    completed: appointments.filter((a) => a.status === "Completed").length,
    revenue: appointments
      .filter((a) => a.status === "Completed")
      .reduce((sum, a) => sum + Number(a.amount || 0), 0)
  }), [appointments]);

  const openBooking = (serviceId, stylistId) => {
    setBooking({
      ...emptyBooking,
      serviceId: String(serviceId || services[0]?.id || 1),
      stylistId: String(stylistId || stylists[0]?.id || 1)
    });
    setMessage("");
    setShowBooking(true);
  };

  const handleBooking = async (event) => {
    event.preventDefault();
    setLoading(true);
    setMessage("");

    if (!apiConnected) {
      setMessage("Please start the Spring Boot backend before booking.");
      setLoading(false);
      return;
    }

    try {
      const response = await fetch(`${API}/appointments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...booking,
          serviceId: Number(booking.serviceId),
          stylistId: Number(booking.stylistId)
        })
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Could not create appointment.");
      }

      setShowBooking(false);
      setBooking(emptyBooking);
      setActiveTab("Appointments");
      setMessage("Your appointment has been booked successfully.");
      await loadData();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  const updateAppointment = async (id, action) => {
    try {
      const response = await fetch(`${API}/appointments/${id}/${action}`, {
        method: "PUT"
      });
      const result = await response.json();

      if (!response.ok) throw new Error(result.message || "Action failed.");

      setMessage(result.message || "Appointment updated.");
      await loadData();
    } catch (error) {
      setMessage(error.message);
    }
  };

  const pageTitles = {
    Home: "Welcome to Glow Studio",
    Services: "Our Beauty Services",
    Stylists: "Meet Our Experts",
    Appointments: "Appointment Management",
    Admin: "Salon Administration",
    Stylist: "Stylist Workspace",
    Receptionist: "Reception Desk"
  };

  const navItems = [
    ["Home", "⌂"],
    ["Services", "✿"],
    ["Stylists", "♙"],
    ["Appointments", "▣"],
    ["Admin", "⚙"],
    ["Stylist", "✂"],
    ["Receptionist", "♡"]
  ];

  const appointmentRows = activeTab === "Stylist"
    ? appointments.filter((a) => a.status !== "Cancelled")
    : appointments;

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-flower">✿</div>
          <div>
            <h2 className="logo">Glow Studio</h2>
            <p className="sidebar-subtitle">BEAUTY & WELLNESS</p>
          </div>
        </div>

        <div className="sidebar-label">MENU</div>
        <nav>
          {navItems.map(([item, icon]) => (
            <button
              key={item}
              className={`nav-link ${activeTab === item ? "active" : ""}`}
              onClick={() => setActiveTab(item)}
            >
              <span className="nav-icon">{icon}</span>
              <span>{item}</span>
              {item === "Appointments" && appointments.length > 0 && (
                <span className="nav-count">{appointments.length}</span>
              )}
            </button>
          ))}
        </nav>

        <div className="sidebar-note">
          <span>🌷</span>
          <p>A little self-care goes a long way.</p>
        </div>

        <div className="sidebar-bottom">
          <div className="profile-icon">G</div>
          <div>
            <strong>Glow Studio</strong>
            <small>Salon Management</small>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <p className="eyebrow">YOUR BEAUTY, OUR PASSION</p>
            <h3>{pageTitles[activeTab]}</h3>
            <p className="topbar-subtitle">A beautiful experience, from booking to glow.</p>
          </div>
          <div className="topbar-actions">
            <span className={`connection-pill ${apiConnected ? "connected" : "disconnected"}`}>
              <span className="connection-dot" />
              {apiConnected ? "Database connected" : "Backend offline"}
            </span>
            <button className="primary-btn" onClick={() => openBooking()}>
              <span>＋</span> New Appointment
            </button>
          </div>
        </header>

        {message && (
          <div className="notice">
            <span>{message}</span>
            <button onClick={() => setMessage("")}>×</button>
          </div>
        )}

        {activeTab === "Home" && (
          <>
            <section className="hero">
              <div className="hero-copy">
                <span className="tag">✦ WELCOME TO GLOW STUDIO</span>
                <h1>Beauty begins with<br /><em>a little self-care.</em></h1>
                <p>Take a moment for yourself. Discover thoughtful treatments, talented artists and a little everyday luxury.</p>
                <button className="primary-btn hero-btn" onClick={() => openBooking()}>
                  Book your experience <span>→</span>
                </button>
                <div className="hero-caption">♡ Relax. Refresh. Rediscover yourself.</div>
              </div>
              <div className="hero-art">
                <div className="hero-circle">
                  <span className="hero-flower">🌸</span>
                  <span className="hero-sparkle sparkle-one">✧</span>
                  <span className="hero-sparkle sparkle-two">✦</span>
                </div>
                <div className="hero-stamp">A MOMENT<br />JUST FOR YOU</div>
              </div>
            </section>

            <section className="stats">
              <div className="stat-card">
                <div className="stat-icon blush">▣</div>
                <p>Total Appointments</p>
                <h2>{stats.total}</h2>
                <small>All bookings</small>
              </div>
              <div className="stat-card">
                <div className="stat-icon sage">♡</div>
                <p>Active Bookings</p>
                <h2>{stats.confirmed}</h2>
                <small>Awaiting completion</small>
              </div>
              <div className="stat-card">
                <div className="stat-icon lavender">✿</div>
                <p>Our Services</p>
                <h2>{services.length}</h2>
                <small>Ways to feel beautiful</small>
              </div>
              <div className="stat-card">
                <div className="stat-icon gold">₹</div>
                <p>Completed Revenue</p>
                <h2>₹{stats.revenue.toLocaleString("en-IN")}</h2>
                <small>Completed appointments</small>
              </div>
            </section>

            <section className="section">
              <div className="section-heading">
                <div>
                  <span className="eyebrow">A LITTLE SOMETHING FOR YOU</span>
                  <h2>Popular services</h2>
                  <p>Choose the treatment that makes you feel your best.</p>
                </div>
                <button className="text-btn" onClick={() => setActiveTab("Services")}>Explore all services →</button>
              </div>
              <div className="service-grid">
                {services.slice(0, 3).map((service) => (
                  <ServiceCard key={service.id} service={service} onBook={() => openBooking(service.id)} />
                ))}
              </div>
            </section>

            <section className="home-quote">
              <span>“</span>
              <div>
                <h3>You deserve to feel wonderful.</h3>
                <p>Make time for yourself. We'll take care of the rest.</p>
              </div>
              <span className="quote-flower">✿</span>
            </section>
          </>
        )}

        {activeTab === "Services" && (
          <section className="section page-section">
            <div className="section-heading">
              <div>
                <span className="eyebrow">OUR TREATMENTS</span>
                <h2>Find your feel-good moment</h2>
                <p>Professional care, personalised just for you.</p>
              </div>
            </div>
            <div className="service-grid">
              {services.map((service) => (
                <ServiceCard key={service.id} service={service} onBook={() => openBooking(service.id)} />
              ))}
            </div>
          </section>
        )}

        {activeTab === "Stylists" && (
          <section className="section page-section">
            <div className="section-heading">
              <div>
                <span className="eyebrow">THE PEOPLE BEHIND THE GLOW</span>
                <h2>Meet your beauty experts</h2>
                <p>Creative hands, caring hearts and a passion for beauty.</p>
              </div>
            </div>
            <div className="stylist-grid">
              {stylists.map((stylist) => (
                <div className="stylist-card" key={stylist.id}>
                  <div className="stylist-avatar">{stylist.icon || "👩🏻"}</div>
                  <span className="stylist-badge">GLOW EXPERT</span>
                  <h3>{stylist.name}</h3>
                  <p>{stylist.specialization}</p>
                  <span className="experience">{stylist.experience || "Experienced professional"}</span>
                  <button className="outline-btn" onClick={() => openBooking(undefined, stylist.id)}>Book with {stylist.name.split(" ")[0]}</button>
                </div>
              ))}
            </div>
          </section>
        )}

        {["Appointments", "Stylist", "Receptionist"].includes(activeTab) && (
          <section className="section page-section">
            <div className="section-heading">
              <div>
                <span className="eyebrow">
                  {activeTab === "Stylist" ? "YOUR DAILY SCHEDULE" : activeTab === "Receptionist" ? "GUEST SERVICES" : "YOUR SALON BOOKINGS"}
                </span>
                <h2>{activeTab === "Stylist" ? "Assigned appointments" : activeTab === "Receptionist" ? "Guest check-in & billing" : "All appointments"}</h2>
                <p>View and manage your salon appointments.</p>
              </div>
              <button className="outline-btn" onClick={loadData}>↻ Refresh</button>
            </div>

            {appointmentRows.length === 0 ? (
              <div className="empty-state">
                <span>🌷</span>
                <h3>No appointments yet</h3>
                <p>Your bookings will appear here once a customer makes a reservation.</p>
                <button className="primary-btn" onClick={() => openBooking()}>Create appointment</button>
              </div>
            ) : (
              <div className="table-container">
                <table>
                  <thead>
                    <tr>
                      <th>Customer</th>
                      <th>Service</th>
                      <th>Stylist</th>
                      <th>Date & time</th>
                      <th>Payment</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {appointmentRows.map((item) => (
                      <tr key={item.id}>
                        <td><strong>{item.customerName}</strong><small className="table-sub">{item.phone}</small></td>
                        <td>{item.serviceName}</td>
                        <td>{item.stylistName}</td>
                        <td>{item.appointmentDate}<small className="table-sub">{item.appointmentTime}</small></td>
                        <td><strong>₹{Number(item.amount || 0).toLocaleString("en-IN")}</strong><small className="table-sub">{item.paymentMethod} · {item.paymentStatus}</small></td>
                        <td><span className={`status ${String(item.status).toLowerCase()}`}>{item.status}</span></td>
                        <td className="action-cell">
                          {item.status !== "Cancelled" && item.status !== "Completed" && (
                            <>
                              {activeTab === "Receptionist" && item.status !== "Checked In" && (
                                <button className="action-btn" onClick={() => updateAppointment(item.id, "check-in")}>Check in</button>
                              )}
                              {activeTab === "Stylist" && (
                                <button className="action-btn" onClick={() => updateAppointment(item.id, "complete")}>Complete</button>
                              )}
                              {activeTab === "Appointments" && (
                                <button className="action-btn" onClick={() => updateAppointment(item.id, "cancel")}>Cancel</button>
                              )}
                            </>
                          )}
                          {activeTab === "Receptionist" && item.paymentStatus !== "PAID" && item.status !== "Cancelled" && (
                            <button className="action-btn" onClick={() => updateAppointment(item.id, "payment-confirmed")}>Mark paid</button>
                          )}
                          {item.status === "Completed" && <span className="muted-action">Finished</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {activeTab === "Admin" && (
          <section className="section page-section">
            <span className="eyebrow">SALON OVERVIEW</span>
            <h2>Admin dashboard</h2>
            <p className="section-intro">A quick look at your salon's activity.</p>
            <div className="stats admin-stats">
              <div className="stat-card"><div className="stat-icon blush">▣</div><p>Total bookings</p><h2>{stats.total}</h2></div>
              <div className="stat-card"><div className="stat-icon sage">✓</div><p>Completed</p><h2>{stats.completed}</h2></div>
              <div className="stat-card"><div className="stat-icon lavender">×</div><p>Cancelled</p><h2>{appointments.filter(a => a.status === "Cancelled").length}</h2></div>
              <div className="stat-card"><div className="stat-icon gold">₹</div><p>Completed revenue</p><h2>₹{stats.revenue.toLocaleString("en-IN")}</h2></div>
            </div>

            <div className="admin-panels">
              <div className="admin-panel">
                <h3>Service catalogue</h3>
                <p>Services currently offered at Glow Studio.</p>
                {services.map((service) => (
                  <div className="mini-row" key={service.id}>
                    <span>{service.icon || "✿"} {service.name}</span>
                    <strong>₹{service.price}</strong>
                  </div>
                ))}
              </div>
              <div className="admin-panel">
                <h3>Our team</h3>
                <p>Your salon's beauty professionals.</p>
                {stylists.map((stylist) => (
                  <div className="mini-row" key={stylist.id}>
                    <span>{stylist.icon || "♡"} {stylist.name}</span>
                    <small>{stylist.specialization}</small>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        <footer>
          <span>✿</span> Glow Studio · Beauty & Wellness <span>✿</span>
          <small>© 2026 Salon Appointment Booking System</small>
        </footer>
      </main>

      {showBooking && (
        <div className="modal-overlay" onMouseDown={(e) => e.target === e.currentTarget && setShowBooking(false)}>
          <div className="booking-modal">
            <button className="close-btn" onClick={() => setShowBooking(false)}>×</button>
            <div className="modal-flower">✿</div>
            <span className="eyebrow">YOUR MOMENT OF SELF-CARE</span>
            <h2>Book an appointment</h2>
            <p>Tell us a little about your visit.</p>

            <form onSubmit={handleBooking}>
              <label>Your name</label>
              <input
                type="text"
                placeholder="Enter your full name"
                value={booking.customerName}
                onChange={(e) => setBooking({ ...booking, customerName: e.target.value })}
                required
              />

              <label>Phone number</label>
              <input
                type="tel"
                placeholder="Enter your phone number"
                pattern="[0-9+\-\s]{10,15}"
                value={booking.phone}
                onChange={(e) => setBooking({ ...booking, phone: e.target.value })}
                required
              />

              <div className="form-row">
                <div>
                  <label>Choose service</label>
                  <select value={booking.serviceId} onChange={(e) => setBooking({ ...booking, serviceId: e.target.value })}>
                    {services.map((service) => <option key={service.id} value={service.id}>{service.name} · ₹{service.price}</option>)}
                  </select>
                </div>
                <div>
                  <label>Choose stylist</label>
                  <select value={booking.stylistId} onChange={(e) => setBooking({ ...booking, stylistId: e.target.value })}>
                    {stylists.map((stylist) => <option key={stylist.id} value={stylist.id}>{stylist.name}</option>)}
                  </select>
                </div>
              </div>

              <div className="form-row">
                <div>
                  <label>Appointment date</label>
                  <input type="date" min={today} value={booking.appointmentDate} onChange={(e) => setBooking({ ...booking, appointmentDate: e.target.value })} required />
                </div>
                <div>
                  <label>Appointment time</label>
                  <select value={booking.appointmentTime} onChange={(e) => setBooking({ ...booking, appointmentTime: e.target.value })} required>
                    <option value="">Select time</option>
                    {["09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00", "18:00"].map((time) => <option key={time} value={time}>{time}</option>)}
                  </select>
                </div>
              </div>

              <label>Payment method</label>
              <div className="payment-options">
                {[
                  ["CASH", "💵", "Cash"],
                  ["UPI", "📱", "UPI"],
                  ["ONLINE", "💳", "Online"],
                  ["OFFLINE", "🏬", "Pay at salon"]
                ].map(([value, icon, label]) => (
                  <button
                    type="button"
                    key={value}
                    className={`payment-option ${booking.paymentMethod === value ? "selected" : ""}`}
                    onClick={() => setBooking({ ...booking, paymentMethod: value })}
                  >
                    <span>{icon}</span>{label}
                  </button>
                ))}
              </div>

              <div className="booking-total">
                <span>Estimated total</span>
                <strong>₹{Number(selectedService?.price || 0).toLocaleString("en-IN")}</strong>
              </div>

              <p className="payment-note">
                Payment is recorded as pending until the salon verifies receipt. Online gateway payment is not activated yet.
              </p>

              <button className="primary-btn submit-btn" type="submit" disabled={loading}>
                {loading ? "Booking..." : "Confirm appointment →"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function ServiceCard({ service, onBook }) {
  return (
    <article className="service-card">
      <div className="service-card-top">
        <div className="service-icon">{service.icon || "✿"}</div>
        <span className="service-duration">{service.duration} min</span>
      </div>
      <h3>{service.name}</h3>
      <p>{service.description || "A little care and attention, just for you."}</p>
      <div className="service-card-bottom">
        <h4>₹{Number(service.price).toLocaleString("en-IN")}</h4>
        <button className="outline-btn" onClick={onBook}>Book now <span>→</span></button>
      </div>
    </article>
  );
}

export default App;