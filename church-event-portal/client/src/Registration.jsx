import { useState, useEffect } from "react";
import axios from "axios";
import "./App.css";
import {
  CheckCircleIcon,
  ExclamationTriangleIcon,
  TrashIcon,
  UserPlusIcon,
  CalendarDaysIcon,
  PhoneIcon,
} from "@heroicons/react/24/outline";

const CLOUDINARY_URL = "https://api.cloudinary.com/v1_1/dcih4tkwz/image/upload";
const UPLOAD_PRESET = "end_of_year_retreat";
const SUPABASE_URL = "https://jsnlvwfdtbcdlvkqfjgd.supabase.co";
const SUPABASE_KEY = "sb_publishable_U5lQbB-PbjHg8c5qRhcDgQ_FmYsmdzE";

function Registration() {
  const [registrants, setRegistrants] = useState([]);
  const [currentPerson, setCurrentPerson] = useState({
    fullName: "",
    location: "",
    phone: "",
    ticketType: "",
  });
  const [paymentScreenshot, setPaymentScreenshot] = useState(null);
  const [status, setStatus] = useState("idle");
  const [mode, setMode] = useState("register");
  const [receiptPhone, setReceiptPhone] = useState("");
  const [receiptFile, setReceiptFile] = useState(null);
  const [receiptStatus, setReceiptStatus] = useState("idle");
  const [receiptMessage, setReceiptMessage] = useState("");

  const normalizePhone = (value) => (value || "").replace(/\D/g, "");

  const handleChange = (e) => {
    setCurrentPerson({ ...currentPerson, [e.target.name]: e.target.value });
  };

  const handleFileChange = (e) => {
    setPaymentScreenshot(e.target.files[0]);
  };

  const addPersonToList = () => {
    if (!currentPerson.fullName || !currentPerson.phone || !currentPerson.location || !currentPerson.ticketType) {
      alert("Please fill in Full Name, Phone Number, Location, and Registering As before adding.");
      return;
    }
    const target = normalizePhone(currentPerson.phone);
    if (registrants.some((r) => normalizePhone(r.phone) === target)) {
      alert("This phone number is already in your group list.");
      return;
    }
    setRegistrants([...registrants, currentPerson]);
    setCurrentPerson({ ...currentPerson, fullName: "", phone: "", ticketType: "" });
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
    if (currentPerson.fullName || currentPerson.phone || currentPerson.location) {
      if (!currentPerson.fullName || !currentPerson.phone || !currentPerson.location || !currentPerson.ticketType) {
        alert("Please complete all attendee fields including Registering As.");
        return;
      }
      const target = normalizePhone(currentPerson.phone);
      if (finalPayload.some((r) => normalizePhone(r.phone) === target)) {
        alert("This phone number is already in your group list.");
        return;
      }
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

      const rows = finalPayload.map((person) => ({
        event_id: "end-of-year-retreat",
        event_title: "End of Year Retreat 2026",
        full_name: person.fullName.trim(),
        email: "",
        phone: person.phone.trim(),
        city_country: person.location.trim(),
        ticket_type: person.ticketType,
        payment_screenshot_url: imageUrl,
      }));

      await axios.post(`${SUPABASE_URL}/rest/v1/event_registrations`, rows, {
        headers: {
          apikey: SUPABASE_KEY,
          "Content-Type": "application/json",
          Prefer: "return=minimal",
        },
      });

      setStatus("success");
      setRegistrants([]);
      setCurrentPerson({ fullName: "", location: "", phone: "", ticketType: "" });
      setPaymentScreenshot(null);
    } catch (error) {
      console.error("Registration Error:", error);
      if (error.response?.status === 409 || error.response?.data?.code === "23505") {
        setStatus("duplicate");
      } else {
        setStatus("error");
      }
    }
  };

  const handleReceiptSubmit = async (e) => {
    e.preventDefault();
    if (!receiptPhone.trim() || !receiptFile) {
      alert("Please enter your registered phone number and choose your payment screenshot.");
      return;
    }

    setReceiptStatus("submitting");
    setReceiptMessage("");

    try {
      const imageFormData = new FormData();
      imageFormData.append("file", receiptFile);
      imageFormData.append("upload_preset", UPLOAD_PRESET);
      const cloudinaryRes = await axios.post(CLOUDINARY_URL, imageFormData);
      const imageUrl = cloudinaryRes.data.secure_url;

      const res = await axios.post(
        `${SUPABASE_URL}/rest/v1/rpc/update_retreat_payment_receipt`,
        {
          target_phone: receiptPhone.trim(),
          receipt_url: imageUrl,
        },
        {
          headers: {
            apikey: SUPABASE_KEY,
            "Content-Type": "application/json",
          },
        }
      );

      if (typeof res.data === "number" && res.data > 0) {
        setReceiptStatus("success");
        setReceiptMessage("Payment receipt uploaded! It is now visible in OTDM Admin.");
        setReceiptPhone("");
        setReceiptFile(null);
      } else {
        setReceiptStatus("not_found");
        setReceiptMessage("No registration found for that phone number. Please check the number you registered with.");
      }
    } catch (error) {
      console.error("Receipt Upload Error:", error);
      setReceiptStatus("error");
      setReceiptMessage("Could not upload receipt. Please try again or contact Admin.");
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
              href="https://chat.whatsapp.com/Gbv2sbO3Lij8B74drEK7VU?s=cl&p=i&iam=2"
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

              <div className="form-card">
                <div className="mode-tabs" role="tablist" aria-label="Registration options">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === "register"}
                    className={`mode-tab ${mode === "register" ? "active" : ""}`}
                    onClick={() => setMode("register")}
                  >
                    Register
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === "paylater"}
                    className={`mode-tab ${mode === "paylater" ? "active" : ""}`}
                    onClick={() => setMode("paylater")}
                  >
                    Upload Receipt
                  </button>
                </div>

                {mode === "register" ? (
                  <form onSubmit={handleFinalSubmit}>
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
                    <input
                      type="text"
                      name="fullName"
                      value={currentPerson.fullName}
                      onChange={handleChange}
                    />
                  </div>

                  <div className="field">
                    <label>Phone Number *</label>
                    <input
                      type="tel"
                      name="phone"
                      value={currentPerson.phone}
                      onChange={handleChange}
                    />
                  </div>

                  <div className="field">
                    <label>Location *</label>
                    <input
                      type="text"
                      name="location"
                      value={currentPerson.location}
                      onChange={handleChange}
                    />
                  </div>

                  <div className="field">
                    <label>Registering As *</label>
                    <select
                      name="ticketType"
                      value={currentPerson.ticketType}
                      onChange={handleChange}
                    >
                      <option value="" disabled hidden></option>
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
                      Choose File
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
                ) : (
                  <form onSubmit={handleReceiptSubmit}>
                    <div className="form-header">
                      <h2 className="form-section-title">Upload Payment Receipt</h2>
                      <span className="fee-pill">GH₵ 150.00 / person</span>
                    </div>

                    <div className="payment-panel">
                      <div>
                        <span className="total-label">Retreat Fee</span>
                        <span className="total-amount">GH₵ 150.00</span>
                      </div>
                      <p className="momo-details">
                        MoMo: <strong>055-070-3541</strong>
                        <br />
                        Name: <strong>Daniel Obeng Tuffour</strong>
                      </p>
                    </div>

                    <div className="form-grid" style={{ marginTop: 16 }}>
                      <div className="field field-full">
                        <label>Registered Phone Number *</label>
                        <input
                          type="tel"
                          value={receiptPhone}
                          onChange={(e) => setReceiptPhone(e.target.value)}
                          required
                        />
                      </div>

                      <div className="field upload-field field-full">
                        <label>MoMo Payment Screenshot *</label>
                        <div className="upload-box">
                          <label htmlFor="paylater-screenshot" className="file-trigger">
                            Choose File
                          </label>
                          <span className="file-name">
                            {receiptFile ? receiptFile.name : "No file chosen"}
                          </span>
                          <input
                            id="paylater-screenshot"
                            type="file"
                            accept="image/*"
                            onChange={(e) => setReceiptFile(e.target.files[0] || null)}
                            className="sr-only"
                          />
                        </div>
                      </div>
                    </div>

                    {receiptStatus === "success" && (
                      <div className="alert-success">{receiptMessage}</div>
                    )}

                    {(receiptStatus === "not_found" || receiptStatus === "error") && (
                      <div className="alert-error">
                        <ExclamationTriangleIcon style={{ width: 18, height: 18, flexShrink: 0 }} />
                        <span>{receiptMessage}</span>
                      </div>
                    )}

                    <button type="submit" className="btn-primary" disabled={receiptStatus === "submitting"}>
                      {receiptStatus === "submitting" ? "Uploading Receipt..." : "Submit Payment Receipt"}
                    </button>
                  </form>
                )}
              </div>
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
