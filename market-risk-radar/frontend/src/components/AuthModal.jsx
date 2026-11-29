import React, { useState, useRef, useEffect } from 'react';
import { 
  ShieldCheck, Lock, User, Mail, Camera, AlertTriangle, 
  CheckCircle, RefreshCw, X, Eye, EyeOff, Sparkles, Scan 
} from 'lucide-react';
import { API_BASE } from '../apiConfig';

export default function AuthModal({ isOpen, onClose, onAuthSuccess, initialMode = 'login' }) {
  const [mode, setMode] = useState(initialMode); // 'login' | 'register' | 'reenroll'
  const [loginStep, setLoginStep] = useState(1); // 1: UserID+Password, 2: Camera Face Verification
  
  // Form fields
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [biometricConsent, setBiometricConsent] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Verification state
  const [tempToken, setTempToken] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [cameraActive, setCameraActive] = useState(false);
  const [faceDetected, setFaceDetected] = useState(false);
  const [verificationStats, setVerificationStats] = useState(null);

  // Camera refs
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const mediaStreamRef = useRef(null);

  // Sync mode if initialMode changes
  useEffect(() => {
    setMode(initialMode);
    setLoginStep(1);
    setErrorMsg('');
    setSuccessMsg('');
  }, [initialMode, isOpen]);

  // Manage camera lifecycle
  useEffect(() => {
    const shouldStartCamera = (isOpen && (mode === 'register' || (mode === 'login' && loginStep === 2) || mode === 'reenroll'));
    if (shouldStartCamera) {
      startCamera();
    } else {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
  }, [isOpen, mode, loginStep]);

  const startCamera = async () => {
    setErrorMsg('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' }
      });
      mediaStreamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.onloadedmetadata = () => {
          videoRef.current.play();
          setCameraActive(true);
        };
      }
    } catch (err) {
      console.error("Camera access error:", err);
      setCameraActive(false);
      setErrorMsg("Camera access failed or permission denied. Please allow camera permissions for facial authentication.");
    }
  };

  const stopCamera = () => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(track => track.stop());
      mediaStreamRef.current = null;
    }
    setCameraActive(false);
  };

  const captureFrameBase64 = () => {
    if (!videoRef.current || !canvasRef.current) return null;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.92);
  };

  // --------------------------------------------------------------------------
  // Registration Handler
  // --------------------------------------------------------------------------
  const handleRegister = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!userId.trim() || !password || !fullName.trim() || !email.trim()) {
      setErrorMsg("All registration fields are required.");
      return;
    }
    if (!biometricConsent) {
      setErrorMsg("Explicit biometric consent is required to securely register your facial template.");
      return;
    }

    const faceBase64 = captureFrameBase64();
    if (!faceBase64) {
      setErrorMsg("Could not capture camera frame. Ensure webcam is active and your face is visible.");
      return;
    }

    setIsLoading(true);
    try {
      const resp = await fetch(`${API_BASE}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: userId.trim(),
          full_name: fullName.trim(),
          email: email.trim(),
          password: password,
          face_image_base64: faceBase64
        })
      });

      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.detail || "Registration failed.");
      }

      setSuccessMsg("Account & Biometric Face Template registered successfully in Supabase! Proceeding to 3-factor login.");
      setTimeout(() => {
        setMode('login');
        setLoginStep(1);
        setSuccessMsg('');
      }, 1500);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  // --------------------------------------------------------------------------
  // Login: Step 1 (User ID + Password Verification)
  // --------------------------------------------------------------------------
  const handleLoginStep1 = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!userId.trim() || !password) {
      setErrorMsg("Please enter both User ID and Password.");
      return;
    }

    setIsLoading(true);
    try {
      const resp = await fetch(`${API_BASE}/api/auth/login/step1`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: userId.trim(),
          password: password
        })
      });

      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.detail || "Invalid credentials.");
      }

      setTempToken(data.temp_token);
      setSuccessMsg("Credentials validated! Step 2: Camera Face Verification required.");
      setLoginStep(2);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  // --------------------------------------------------------------------------
  // Login: Step 2 (Biometric Camera Face Verification + Liveness)
  // --------------------------------------------------------------------------
  const handleLoginStep2Face = async () => {
    setErrorMsg('');
    setSuccessMsg('');

    if (!tempToken) {
      setErrorMsg("Session expired. Please restart login.");
      setLoginStep(1);
      return;
    }

    const faceBase64 = captureFrameBase64();
    if (!faceBase64) {
      setErrorMsg("Could not capture camera frame. Ensure webcam is active and your face is visible.");
      return;
    }

    setIsLoading(true);
    try {
      const resp = await fetch(`${API_BASE}/api/auth/login/step2-face`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          temp_token: tempToken,
          face_image_base64: faceBase64
        })
      });

      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.detail || "Facial authentication failed.");
      }

      // Successful verification
      setVerificationStats({
        similarity: data.similarity_pct,
        liveness: data.liveness_score,
        distance: data.distance
      });
      setSuccessMsg(`Face Verified! Match: ${data.similarity_pct}% (Liveness Passed). Access granted.`);

      // Store session
      localStorage.setItem('marketpulse_token', data.token);
      localStorage.setItem('marketpulse_user', JSON.stringify(data.user));

      setTimeout(() => {
        stopCamera();
        if (onAuthSuccess) {
          onAuthSuccess(data.user, data.token);
        }
        onClose();
      }, 1200);

    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  // --------------------------------------------------------------------------
  // Re-enroll Face Template Handler
  // --------------------------------------------------------------------------
  const handleReEnroll = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!userId.trim() || !password) {
      setErrorMsg("User ID and Password are required to re-enroll biometric template.");
      return;
    }

    const faceBase64 = captureFrameBase64();
    if (!faceBase64) {
      setErrorMsg("Could not capture camera frame. Ensure webcam is active.");
      return;
    }

    setIsLoading(true);
    try {
      const resp = await fetch(`${API_BASE}/api/auth/face/re-enroll`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: userId.trim(),
          password: password,
          new_face_image_base64: faceBase64
        })
      });

      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.detail || "Re-enrollment failed.");
      }

      setSuccessMsg("Biometric facial template updated successfully in Supabase! You can now log in.");
      setTimeout(() => {
        setMode('login');
        setLoginStep(1);
        setSuccessMsg('');
      }, 1500);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" style={{
      position: 'fixed',
      top: 0, left: 0, right: 0, bottom: 0,
      background: 'rgba(20, 27, 43, 0.65)',
      backdropFilter: 'blur(8px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 9999,
      padding: '16px'
    }}>
      <div className="auth-card" style={{
        background: '#FFFFFF',
        borderRadius: '24px',
        width: '100%',
        maxWidth: '480px',
        boxShadow: '0 20px 50px rgba(94, 59, 219, 0.2), 0 4px 12px rgba(0,0,0,0.06)',
        overflow: 'hidden',
        border: '1px solid #E9EDFF',
        animation: 'modalSlideUp 0.25s cubic-bezier(0.16, 1, 0.3, 1)'
      }}>
        {/* Modal Header */}
        <div style={{
          background: 'linear-gradient(135deg, #5E3BDB 0%, #7858F5 100%)',
          padding: '24px',
          color: '#FFFFFF',
          position: 'relative'
        }}>
          <button 
            onClick={() => { stopCamera(); onClose(); }}
            style={{
              position: 'absolute',
              top: '18px',
              right: '18px',
              background: 'rgba(255, 255, 255, 0.15)',
              border: 'none',
              borderRadius: '50%',
              width: '32px',
              height: '32px',
              color: '#FFFFFF',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'background 0.2s'
            }}
          >
            <X size={18} />
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
            <div style={{
              background: 'rgba(255, 255, 255, 0.2)',
              borderRadius: '12px',
              padding: '8px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <ShieldCheck size={24} color="#FFFFFF" />
            </div>
            <div>
              <h2 style={{ fontSize: '20px', fontWeight: '700', margin: 0 }}>
                {mode === 'login' ? 'Institutional Secure Login' : (mode === 'register' ? 'Register Biometric Account' : 'Re-enroll Face Template')}
              </h2>
              <span style={{ fontSize: '12px', color: '#E9EDFF', opacity: 0.9 }}>
                Mandatory: User ID + Password + Face Verification
              </span>
            </div>
          </div>

          {/* Mode Switch Tabs */}
          <div style={{
            display: 'flex',
            background: 'rgba(255, 255, 255, 0.15)',
            borderRadius: '12px',
            padding: '4px',
            marginTop: '16px'
          }}>
            <button
              type="button"
              onClick={() => { setMode('login'); setLoginStep(1); setErrorMsg(''); setSuccessMsg(''); }}
              style={{
                flex: 1,
                padding: '8px',
                border: 'none',
                borderRadius: '8px',
                background: mode === 'login' ? '#FFFFFF' : 'transparent',
                color: mode === 'login' ? '#5E3BDB' : '#FFFFFF',
                fontWeight: '600',
                fontSize: '13px',
                cursor: 'pointer',
                transition: 'all 0.2s'
              }}
            >
              Sign In (3-Factor)
            </button>
            <button
              type="button"
              onClick={() => { setMode('register'); setErrorMsg(''); setSuccessMsg(''); }}
              style={{
                flex: 1,
                padding: '8px',
                border: 'none',
                borderRadius: '8px',
                background: mode === 'register' ? '#FFFFFF' : 'transparent',
                color: mode === 'register' ? '#5E3BDB' : '#FFFFFF',
                fontWeight: '600',
                fontSize: '13px',
                cursor: 'pointer',
                transition: 'all 0.2s'
              }}
            >
              Create Account
            </button>
            <button
              type="button"
              onClick={() => { setMode('reenroll'); setErrorMsg(''); setSuccessMsg(''); }}
              style={{
                flex: 1,
                padding: '8px',
                border: 'none',
                borderRadius: '8px',
                background: mode === 'reenroll' ? '#FFFFFF' : 'transparent',
                color: mode === 'reenroll' ? '#5E3BDB' : '#FFFFFF',
                fontWeight: '600',
                fontSize: '13px',
                cursor: 'pointer',
                transition: 'all 0.2s'
              }}
            >
              Re-enroll Face
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div style={{ padding: '24px', maxHeight: '70vh', overflowY: 'auto' }}>
          {errorMsg && (
            <div style={{
              background: '#FEE2E2',
              border: '1px solid rgba(220, 38, 38, 0.3)',
              color: '#B91C1C',
              borderRadius: '12px',
              padding: '12px',
              fontSize: '13px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              marginBottom: '16px'
            }}>
              <AlertTriangle size={18} style={{ flexShrink: 0 }} />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div style={{
              background: '#DCFCE7',
              border: '1px solid rgba(22, 163, 74, 0.3)',
              color: '#15803D',
              borderRadius: '12px',
              padding: '12px',
              fontSize: '13px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              marginBottom: '16px'
            }}>
              <CheckCircle size={18} style={{ flexShrink: 0 }} />
              <span>{successMsg}</span>
            </div>
          )}

          {/* ================================================================
              LOGIN VIEW
              ================================================================ */}
          {mode === 'login' && (
            <div>
              {loginStep === 1 ? (
                <form onSubmit={handleLoginStep1}>
                  <div style={{ marginBottom: '16px' }}>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#141B2B', marginBottom: '6px' }}>
                      Unique User ID
                    </label>
                    <div style={{ position: 'relative' }}>
                      <User size={16} style={{ position: 'absolute', left: '12px', top: '12px', color: '#6B7280' }} />
                      <input
                        type="text"
                        placeholder="e.g. amol_trader"
                        value={userId}
                        onChange={(e) => setUserId(e.target.value)}
                        required
                        style={{
                          width: '100%',
                          padding: '10px 12px 10px 38px',
                          borderRadius: '12px',
                          border: '1px solid #DCE2F7',
                          fontSize: '14px',
                          outline: 'none',
                          boxSizing: 'border-box'
                        }}
                      />
                    </div>
                  </div>

                  <div style={{ marginBottom: '20px' }}>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#141B2B', marginBottom: '6px' }}>
                      Password
                    </label>
                    <div style={{ position: 'relative' }}>
                      <Lock size={16} style={{ position: 'absolute', left: '12px', top: '12px', color: '#6B7280' }} />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        placeholder="Enter password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        style={{
                          width: '100%',
                          padding: '10px 40px 10px 38px',
                          borderRadius: '12px',
                          border: '1px solid #DCE2F7',
                          fontSize: '14px',
                          outline: 'none',
                          boxSizing: 'border-box'
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        style={{
                          position: 'absolute',
                          right: '12px',
                          top: '10px',
                          background: 'none',
                          border: 'none',
                          color: '#6B7280',
                          cursor: 'pointer'
                        }}
                      >
                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>

                  <div style={{
                    background: '#F1F3FF',
                    borderRadius: '12px',
                    padding: '12px',
                    fontSize: '12px',
                    color: '#484555',
                    marginBottom: '20px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px'
                  }}>
                    <ShieldCheck size={16} color="#5E3BDB" style={{ flexShrink: 0 }} />
                    <span>Step 1: Credential verification. Step 2 will open your camera for mandatory face recognition.</span>
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading}
                    style={{
                      width: '100%',
                      padding: '12px',
                      borderRadius: '12px',
                      background: 'linear-gradient(135deg, #5E3BDB 0%, #7858F5 100%)',
                      color: '#FFFFFF',
                      border: 'none',
                      fontSize: '14px',
                      fontWeight: '600',
                      cursor: isLoading ? 'not-allowed' : 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      boxShadow: '0 4px 14px rgba(94, 59, 219, 0.3)'
                    }}
                  >
                    {isLoading ? <RefreshCw size={18} className="spin-animate" /> : <Camera size={18} />}
                    {isLoading ? 'Verifying Credentials...' : 'Continue to Face Verification'}
                  </button>
                </form>
              ) : (
                /* STEP 2: Camera Face Verification */
                <div>
                  <div style={{ textAlign: 'center', marginBottom: '14px' }}>
                    <span style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '4px 12px',
                      borderRadius: '20px',
                      background: '#E6DEFF',
                      color: '#5E3BDB',
                      fontSize: '12px',
                      fontWeight: '700'
                    }}>
                      <Scan size={14} /> Step 2: Facial Biometric Verification
                    </span>
                    <p style={{ fontSize: '13px', color: '#6B7280', margin: '8px 0 0' }}>
                      Position your face within the frame. Anti-spoofing and VGG-Face recognition active.
                    </p>
                  </div>

                  {/* Camera Viewport */}
                  <div style={{
                    position: 'relative',
                    width: '100%',
                    height: '260px',
                    borderRadius: '16px',
                    overflow: 'hidden',
                    background: '#000000',
                    marginBottom: '16px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 8px 24px rgba(0,0,0,0.15)'
                  }}>
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        transform: 'scaleX(-1)' // Mirror view
                      }}
                    />

                    {/* Biometric Oval Overlay */}
                    <div style={{
                      position: 'absolute',
                      width: '180px',
                      height: '220px',
                      border: '2px dashed #5E3BDB',
                      borderRadius: '50%',
                      boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.3)',
                      pointerEvents: 'none',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}>
                      <div style={{
                        width: '100%',
                        height: '2px',
                        background: '#5E3BDB',
                        boxShadow: '0 0 8px #7858F5',
                        animation: 'scannerSweep 2s ease-in-out infinite'
                      }} />
                    </div>

                    {!cameraActive && (
                      <div style={{
                        position: 'absolute',
                        color: '#FFFFFF',
                        textAlign: 'center',
                        padding: '16px'
                      }}>
                        <RefreshCw size={24} className="spin-animate" style={{ marginBottom: '8px' }} />
                        <div style={{ fontSize: '13px' }}>Initializing device camera...</div>
                      </div>
                    )}
                  </div>

                  <div style={{ display: 'flex', gap: '10px' }}>
                    <button
                      type="button"
                      onClick={() => setLoginStep(1)}
                      style={{
                        flex: 1,
                        padding: '10px',
                        borderRadius: '12px',
                        background: '#F1F3FF',
                        border: '1px solid #DCE2F7',
                        color: '#484555',
                        fontSize: '13px',
                        fontWeight: '600',
                        cursor: 'pointer'
                      }}
                    >
                      Back
                    </button>
                    <button
                      type="button"
                      disabled={isLoading || !cameraActive}
                      onClick={handleLoginStep2Face}
                      style={{
                        flex: 2,
                        padding: '12px',
                        borderRadius: '12px',
                        background: 'linear-gradient(135deg, #15803D 0%, #16A34A 100%)',
                        color: '#FFFFFF',
                        border: 'none',
                        fontSize: '14px',
                        fontWeight: '600',
                        cursor: (isLoading || !cameraActive) ? 'not-allowed' : 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '8px',
                        boxShadow: '0 4px 14px rgba(22, 163, 74, 0.3)'
                      }}
                    >
                      {isLoading ? <RefreshCw size={18} className="spin-animate" /> : <CheckCircle size={18} />}
                      {isLoading ? 'Verifying Face Match...' : 'Verify Face & Sign In'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ================================================================
              REGISTRATION VIEW
              ================================================================ */}
          {mode === 'register' && (
            <form onSubmit={handleRegister}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', color: '#141B2B', marginBottom: '4px' }}>
                    Full Name
                  </label>
                  <input
                    type="text"
                    placeholder="Amol Patil"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                    style={{
                      width: '100%',
                      padding: '8px 10px',
                      borderRadius: '10px',
                      border: '1px solid #DCE2F7',
                      fontSize: '13px',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', color: '#141B2B', marginBottom: '4px' }}>
                    Email Address
                  </label>
                  <input
                    type="email"
                    placeholder="amol@fintech.in"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    style={{
                      width: '100%',
                      padding: '8px 10px',
                      borderRadius: '10px',
                      border: '1px solid #DCE2F7',
                      fontSize: '13px',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '14px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', color: '#141B2B', marginBottom: '4px' }}>
                    Unique User ID
                  </label>
                  <input
                    type="text"
                    placeholder="amol_investor"
                    value={userId}
                    onChange={(e) => setUserId(e.target.value)}
                    required
                    style={{
                      width: '100%',
                      padding: '8px 10px',
                      borderRadius: '10px',
                      border: '1px solid #DCE2F7',
                      fontSize: '13px',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', color: '#141B2B', marginBottom: '4px' }}>
                    Password
                  </label>
                  <input
                    type="password"
                    placeholder="Strong password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    style={{
                      width: '100%',
                      padding: '8px 10px',
                      borderRadius: '10px',
                      border: '1px solid #DCE2F7',
                      fontSize: '13px',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>
              </div>

              {/* Camera Face Enrollment Viewport */}
              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', color: '#141B2B', marginBottom: '4px' }}>
                  Register Facial Biometric Template
                </label>
                <div style={{
                  position: 'relative',
                  width: '100%',
                  height: '180px',
                  borderRadius: '14px',
                  overflow: 'hidden',
                  background: '#000000',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      transform: 'scaleX(-1)'
                    }}
                  />
                  <div style={{
                    position: 'absolute',
                    width: '120px',
                    height: '150px',
                    border: '2px dashed #7858F5',
                    borderRadius: '50%',
                    boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.25)',
                    pointerEvents: 'none'
                  }} />
                </div>
              </div>

              {/* Mandatory Biometric Consent */}
              <div style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '8px',
                background: '#F9F9FF',
                padding: '10px',
                borderRadius: '10px',
                border: '1px solid #E9EDFF',
                marginBottom: '16px'
              }}>
                <input
                  type="checkbox"
                  id="biometricConsent"
                  checked={biometricConsent}
                  onChange={(e) => setBiometricConsent(e.target.checked)}
                  required
                  style={{ marginTop: '2px', cursor: 'pointer' }}
                />
                <label htmlFor="biometricConsent" style={{ fontSize: '11px', color: '#484555', cursor: 'pointer', lineHeight: '1.4' }}>
                  <strong>Explicit Biometric Consent:</strong> I agree to register a mathematical face vector template for authentication. 
                  Templates are encrypted and never stored as raw photographs, complying with Supabase RLS policies.
                </label>
              </div>

              <button
                type="submit"
                disabled={isLoading || !cameraActive || !biometricConsent}
                style={{
                  width: '100%',
                  padding: '12px',
                  borderRadius: '12px',
                  background: 'linear-gradient(135deg, #5E3BDB 0%, #7858F5 100%)',
                  color: '#FFFFFF',
                  border: 'none',
                  fontSize: '14px',
                  fontWeight: '600',
                  cursor: (isLoading || !cameraActive || !biometricConsent) ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  boxShadow: '0 4px 14px rgba(94, 59, 219, 0.3)'
                }}
              >
                {isLoading ? <RefreshCw size={18} className="spin-animate" /> : <Sparkles size={18} />}
                {isLoading ? 'Extracting Vector & Registering...' : 'Capture Face & Register Account'}
              </button>
            </form>
          )}

          {/* ================================================================
              RE-ENROLL VIEW
              ================================================================ */}
          {mode === 'reenroll' && (
            <form onSubmit={handleReEnroll}>
              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', color: '#141B2B', marginBottom: '4px' }}>
                  Registered User ID
                </label>
                <input
                  type="text"
                  placeholder="Enter User ID"
                  value={userId}
                  onChange={(e) => setUserId(e.target.value)}
                  required
                  style={{
                    width: '100%',
                    padding: '8px 10px',
                    borderRadius: '10px',
                    border: '1px solid #DCE2F7',
                    fontSize: '13px',
                    boxSizing: 'border-box'
                  }}
                />
              </div>

              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', color: '#141B2B', marginBottom: '4px' }}>
                  Account Password (Required for Security)
                </label>
                <input
                  type="password"
                  placeholder="Enter password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  style={{
                    width: '100%',
                    padding: '8px 10px',
                    borderRadius: '10px',
                    border: '1px solid #DCE2F7',
                    fontSize: '13px',
                    boxSizing: 'border-box'
                  }}
                />
              </div>

              {/* Camera Viewport */}
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', color: '#141B2B', marginBottom: '4px' }}>
                  Look at the camera for new template capture
                </label>
                <div style={{
                  position: 'relative',
                  width: '100%',
                  height: '180px',
                  borderRadius: '14px',
                  overflow: 'hidden',
                  background: '#000000',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      transform: 'scaleX(-1)'
                    }}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading || !cameraActive}
                style={{
                  width: '100%',
                  padding: '12px',
                  borderRadius: '12px',
                  background: 'linear-gradient(135deg, #B45309 0%, #D97706 100%)',
                  color: '#FFFFFF',
                  border: 'none',
                  fontSize: '14px',
                  fontWeight: '600',
                  cursor: (isLoading || !cameraActive) ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px'
                }}
              >
                {isLoading ? <RefreshCw size={18} className="spin-animate" /> : <RefreshCw size={18} />}
                {isLoading ? 'Updating Biometrics in Supabase...' : 'Update Facial Template'}
              </button>
            </form>
          )}

          {/* Hidden Canvas for Frame Capture */}
          <canvas ref={canvasRef} style={{ display: 'none' }} />
        </div>
      </div>
    </div>
  );
}
