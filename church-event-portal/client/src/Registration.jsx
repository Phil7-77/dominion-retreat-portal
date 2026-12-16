import { useState, useEffect } from "react";
import axios from "axios";
import "./App.css";
import {
  UserIcon,
  MapPinIcon,
  PhoneIcon,
  CameraIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  TrashIcon,
  UserPlusIcon,
  CalendarDaysIcon,
} from "@heroicons/react/24/outline";

const CLOUDINARY_URL = "https://api.cloudinary.com/v1_1/dcih4tkwz/image/upload";
const UPLOAD_PRESET = "end_of_year_retreat";
const BACKEND_URL = "https://dominion-backend-lt5m.onrender.com";

function Registration() {
  const [registrants, setRegistrants] = useState([]);
  const [currentPerson, setCurrentPerson] = useState({
    fullName: "",
    location: "",
    phone: "",
    ticketType: "Worker",
  });
  const [paymentScreenshot, setPaymentScreenshot] = useState(null);
  const [status, setStatus] = useState("idle");

  const handleChange = (e) => {
    setCurrentPerson({ ...currentPerson, [e.target.name]: e.target.value });
  };

  const handleFileChange = (e) => {
    setPaymentScreenshot(e.target.files[0]);
  };

  const addPersonToList = () => {
    if (!currentPerson.fullName || !currentPerson.phone || !currentPerson.location) {
      alert("Please fill in Full Name, Phone Number, and Location before adding.");
      return;
    }
    setRegistrants([...registrants, currentPerson]);
    setCurrentPerson({ ...currentPerson, fullName: "", phone: "" });
  };

  const removePerson = (index) => {
    setRegistrants(registrants.filter((_, i) => i !== index));
  };

  const calculateTotal = () => {
    let total = registrants.length * 150;
    if (currentPerson.fullName && currentPerson.phone) {
      total += 150;
    }
    return total;
  };

  const handleFinalSubmit = async (e) => {
    e.preventDefault();

    const finalPayload = [...registrants];
    if (currentPerson.fullName && currentPerson.phone && currentPerson.location) {
      finalPayload.push(currentPerson);
    }

    if (finalPayload.length === 0) {
      alert("Please enter your details to register.");
      return;
    }

    setStatus("submitting");

    try {
      let imageUrl = "Pay Later";

      if (paymentScreenshot) {
        const imageFormData = new FormData();
        imageFormData.append("file", paymentScreenshot);
        imageFormData.append("upload_preset", UPLOAD_PRESET);
        const cloudinaryRes = await axios.post(CLOUDINARY_URL, imageFormData);
        imageUrl = cloudinaryRes.data.secure_url;
      }

      const peopleToRegister = finalPayload.map((person) => ({
        fullName: person.fullName,
        location: person.location,
        phone: person.phone,
        ticketType: person.ticketType,
        paymentScreenshot: imageUrl,
      }));

      await axios.post(`${BACKEND_URL}/api/register-group`, {
        registrants: peopleToRegister,
      });

      setStatus("success");
      setRegistrants([]);
      setCurrentPerson({ fullName: "", location: "", phone: "", ticketType: "Worker" });
      setPaymentScreenshot(null);
    } catch (error) {
      console.error("Registration Error:", error);
      if (error.response && error.response.status === 409) {
        setStatus("duplicate");
      } else {
        setStatus("error");
      }
    }
  };

  const [timeLeft, setTimeLeft] = useState({});
  useEffect(() => {
    const targetDate = new Date("December 28, 2026 15:00:00").getTime();
    const timer = setInterval(() => {
      const now = new Date().getTime();
      const difference = targetDate - now;
      if (difference > 0) {
        setTimeLeft({
          days: Math.floor(difference / (1000 * 60 * 60 * 24)),
          hours: Math.floor((difference / (1000 * 60 * 60)) % 24),
          minutes: Math.floor((difference / 1000 / 60) % 60),
          seconds: Math.floor((difference / 1000) % 60),
        });
      } else {
        clearInterval(timer);
        setTimeLeft(null);
      }
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="portal-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <div className="brand-logo-wrap">
              <img src="/otdm-logo.png" alt="OT Daniel Ministry Logo" className="brand-logo" />
            </div>
            <div>
              <p className="brand-title">OT Daniel Ministry</p>
              <p className="brand-sub">Retreat Registration</p>
            </div>
          </div>
          <a href="https://otdm.org" className="back-link">
            Back to otdm.org
          </a>
        </div>
      </header>

      <main className="main-wrap">
        {status === "success" ? (
          <div className="success-wrap">
            <CheckCircleIcon
              style={{ width: 48, height: 48, color: "#C96209", margin: "0 auto 14px" }}
            />
            <h1 className="hero-title" style={{ fontSize: "1.8rem" }}>
              Registration Complete
            </h1>
            <p className="hero-copy">
              Your End of Year Retreat registration has been recorded. Join the Retreat WhatsApp
              platform below for departure updates.
            </p>
            <a
              href="https://chat.whatsapp.com/FAz7Wb4gmNT5m0DjaIrGsi?mode=hqrt1"
              target="_blank"
              rel="noopener noreferrer"
              className="btn-whatsapp"
            >
              Join Retreat WhatsApp Group
            </a>
            <div style={{ marginTop: 24, borderTop: "1px solid #E6DFD5", paddingTop: 18 }}>
              <button
                type="button"
                className="btn-outline"
                style={{ marginTop: 0 }}
                onClick={() => window.location.reload()}
              >
                Register Another Person
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Top Event Header + Countdown */}
            <div className="event-banner">
              <div>
                <p className="eyebrow">Dec 28 – 31, 2026 · Akrowa Retreat Center</p>
                <h1 className="hero-title">End of Year Retreat 2026</h1>
                <div className="meta-inline">
                  <span className="meta-inline-item">
                    <CalendarDaysIcon className="meta-icon" />
                    Departs Mon 28 Dec, 3:00 PM · Returns Thu 31 Dec, 8:00 AM
                  </span>
                  <span className="meta-inline-item">
                    <PhoneIcon className="meta-icon" />
                    0554316107 / 0553323073 / 0550460560
                  </span>
                </div>
              </div>

              {timeLeft && (
                <div className="countdown-strip" aria-label="Departure countdown">
                  <div className="countdown-box">
                    <span className="countdown-val">{timeLeft.days || 0}</span>
                    <span className="countdown-lbl">Days</span>
                  </div>
                  <div className="countdown-box">
                    <span className="countdown-val">{timeLeft.hours || 0}</span>
                    <span className="countdown-lbl">Hrs</span>
                  </div>
                  <div className="countdown-box">
                    <span className="countdown-val">{timeLeft.minutes || 0}</span>
                    <span className="countdown-lbl">Mins</span>
                  </div>
                  <div className="countdown-box">
                    <span className="countdown-val">{timeLeft.seconds || 0}</span>
                    <span className="countdown-lbl">Secs</span>
                  </div>
                </div>
              )}
            </div>

            {/* Balanced 2-Column Workspace: Flyer (Left) + Form & Payment (Right) */}
            <div className="portal-grid">
              <div className="flyer-card">
                <img
                  src="/retreat-flyer.jpeg"
                  alt="End of Year Retreat 2026 Flyer"
                  className="flyer-img"
                />
              </div>

              <form onSubmit={handleFinalSubmit} className="form-card">
                <div className="form-header">
                  <h2 className="form-section-title">Attendee Registration</h2>
                  <span className="fee-pill">GH₵ 150.00 / person</span>
                </div>

                {registrants.length > 0 && (
                  <div className="roster-box">
                    <p className="roster-title">Group Members ({registrants.length})</p>
                    {registrants.map((person, idx) => (
                      <div key={idx} className="roster-item">
                        <div>
                          <span className="roster-name">{person.fullName}</span>
                          <span className="roster-meta">
                            {person.ticketType} · {person.location} · {person.phone}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => removePerson(idx)}
                          style={{
                            background: "none",
                            border: "none",
                            cursor: "pointer",
                            color: "#B91C1C",
                          }}
                          aria-label="Remove attendee"
                        >
                          <TrashIcon style={{ width: 18, height: 18 }} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="form-grid">
                  <div className="field">
                    <label>Full Name *</label>
                    <div className="input-box">
                      <UserIcon className="input-icon" />
                      <input
                        type="text"
                        name="fullName"
                        value={currentPerson.fullName}
                        onChange={handleChange}
                        className="with-icon"
                      />
                    </div>
                  </div>

                  <div className="field">
                    <label>Phone Number *</label>
                    <div className="input-box">
                      <PhoneIcon className="input-icon" />
                      <input
                        type="tel"
                        name="phone"
                        value={currentPerson.phone}
                        onChange={handleChange}
                        className="with-icon"
                      />
                    </div>
                  </div>

                  <div className="field">
                    <label>Location / Branch *</label>
                    <div className="input-box">
                      <MapPinIcon className="input-icon" />
                      <input
                        type="text"
                        name="location"
                        value={currentPerson.location}
                        onChange={handleChange}
                        className="with-icon"
                      />
                    </div>
                  </div>

                  <div className="field">
                    <label>Registering As</label>
                    <select
                      name="ticketType"
                      value={currentPerson.ticketType}
                      onChange={handleChange}
                    >
                      <option value="Worker">Worker (GH₵ 150.00)</option>
                      <option value="Student">Student (GH₵ 150.00)</option>
                    </select>
                  </div>
                </div>

                <button type="button" onClick={addPersonToList} className="btn-outline">
                  <UserPlusIcon style={{ width: 18, height: 18 }} />
                  <span>Add Another Person to Group</span>
                </button>

                <div className="payment-panel">
                  <div>
                    <span className="total-label">Total Due</span>
                    <span className="total-amount">GH₵ {calculateTotal()}.00</span>
                  </div>
                  <p className="momo-details">
                    MoMo: <strong>055-070-3541</strong>
                    <br />
                    Name: <strong>Daniel Obeng Tuffour</strong>
                  </p>
                </div>

                <div className="field upload-field">
                  <label>Payment Screenshot (Optional)</label>
                  <div className="upload-box">
                    <label htmlFor="payment-screenshot" className="file-trigger">
                      <CameraIcon style={{ width: 16, height: 16 }} />
                      <span>Choose File</span>
                    </label>
                    <span className="file-name">
                      {paymentScreenshot ? paymentScreenshot.name : "No file chosen"}
                    </span>
                    <input
                      id="payment-screenshot"
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                      className="sr-only"
                    />
                  </div>
                  {!paymentScreenshot && (
                    <span className="helper-note">
                      You can skip this if you will complete MoMo payment later.
                    </span>
                  )}
                </div>

                {status === "duplicate" && (
                  <div className="alert-error">
                    <ExclamationTriangleIcon style={{ width: 18, height: 18, flexShrink: 0 }} />
                    <span>This member is already registered.</span>
                  </div>
                )}

                {status === "error" && (
                  <div className="alert-error">
                    <ExclamationTriangleIcon style={{ width: 18, height: 18, flexShrink: 0 }} />
                    <span>Connection failed. Please try again or contact Admin.</span>
                  </div>
                )}

                <button type="submit" className="btn-primary" disabled={status === "submitting"}>
                  {status === "submitting" ? "Processing Registration..." : "Complete Registration"}
                </button>
              </form>
            </div>
          </>
        )}
      </main>

      <footer className="portal-footer">
        &copy; {new Date().getFullYear()} Obeng Tuffour Daniel Ministry (OTDM)
      </footer>
    </div>
  );
}

export default Registration;
