import { useCallback, useEffect, useRef, useState } from "react";
import { BarChart3, Briefcase, Building2, ClipboardCheck, FileCheck, FileText, Loader2, LogOut, Mic, MicOff, Play, Send, ShieldCheck, Upload, UserRound, Video, VideoOff, Volume2, VolumeX } from "lucide-react";
import { api } from "../lib/api";

export default function Dashboard({ token, user, onLogout }) {
  const [summary, setSummary] = useState(null);
  const [prepPlan, setPrepPlan] = useState(null);
  const [resumeDraft, setResumeDraft] = useState(null);
  const [roles, setRoles] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [interview, setInterview] = useState(null);
  const [answer, setAnswer] = useState("");
  const [report, setReport] = useState(null);
  const [reports, setReports] = useState([]);
  const [systemCheck, setSystemCheck] = useState(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [mediaStream, setMediaStream] = useState(null);
  const [mediaError, setMediaError] = useState("");
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [audioError, setAudioError] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [voiceConversation, setVoiceConversation] = useState(true);
  const videoRef = useRef(null);
  const recognitionRef = useRef(null);
  const [form, setForm] = useState({
    resume: null,
    resumeText: "",
    techStacks: "",
    previousRoles: "",
    targetRole: "",
    yearsOfExperience: "",
    seniorityLevel: "mid",
  });
  const [loading, setLoading] = useState("dashboard");
  const [message, setMessage] = useState("");
  const isCameraOn = Boolean(mediaStream?.getVideoTracks().some((track) => track.enabled && track.readyState === "live"));
  const isMicOn = Boolean(mediaStream?.getAudioTracks().some((track) => track.enabled && track.readyState === "live"));
  const supportsVoiceAnswer = typeof window !== "undefined" && Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);

  const refreshDashboard = useCallback(async () => {
    const payload = await api.dashboard(token);
    setSummary(payload.data);
  }, [token]);

  const startMedia = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setMediaError("Camera and microphone are not available in this browser.");
      return;
    }

    setMediaError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      stream.getTracks().forEach((track) => {
        track.enabled = true;
        track.onended = () => {
          if (interview?.status !== "completed") setMediaError("Camera or microphone stopped. Reconnecting media.");
        };
      });
      setMediaStream(stream);
    } catch {
      setMediaError("Allow camera and microphone access to use live simulation.");
    }
  }, [interview?.status]);

  useEffect(() => {
    let ignore = false;

    async function loadDashboard() {
      try {
        const [dashboardPayload, rolesPayload, companyPayload, checkPayload, reportsPayload] = await Promise.all([
          api.dashboard(token),
          api.jobRoles(token),
          api.topCompanyQuestions(token),
          api.systemCheck(token),
          api.interviewReports(token),
        ]);
        if (!ignore) {
          setSummary(dashboardPayload.data);
          setRoles(rolesPayload.data.roles || []);
          setCompanies(companyPayload.data.companies || []);
          setSystemCheck(checkPayload.data);
          setReports(reportsPayload.data.reports || []);
        }
      } catch (err) {
        if (!ignore) setMessage(err.message);
      } finally {
        if (!ignore) setLoading("");
      }
    }

    loadDashboard();

    return () => {
      ignore = true;
    };
  }, [token]);

  useEffect(() => {
    if (videoRef.current) videoRef.current.srcObject = mediaStream;
  }, [mediaStream]);

  useEffect(() => {
    if (!interview || interview.status === "completed" || mediaStream) return undefined;
    const mediaStarter = window.setTimeout(() => {
      void startMedia();
    }, 0);
    return () => window.clearTimeout(mediaStarter);
  }, [interview, mediaStream, startMedia]);

  useEffect(() => {
    if (!interview || interview.status === "completed") return undefined;

    const monitor = window.setInterval(() => {
      setMediaStream((stream) => {
        if (!stream) {
          void startMedia();
          return stream;
        }

        const tracks = stream.getTracks();
        const hasLiveAudio = tracks.some((track) => track.kind === "audio" && track.readyState === "live");
        const hasLiveVideo = tracks.some((track) => track.kind === "video" && track.readyState === "live");
        if (!hasLiveAudio || !hasLiveVideo) {
          tracks.forEach((track) => track.stop());
          void startMedia();
          return null;
        }

        tracks.forEach((track) => {
          track.enabled = true;
        });
        return stream;
      });
    }, 2000);

    return () => window.clearInterval(monitor);
  }, [interview, startMedia]);

  useEffect(() => {
    if (!interview || interview.status === "completed") return undefined;
    const timer = window.setInterval(() => setElapsedSeconds((current) => current + 1), 1000);
    return () => window.clearInterval(timer);
  }, [interview]);

  useEffect(() => {
    return () => {
      stopMedia();
      window.speechSynthesis?.cancel();
      recognitionRef.current?.abort();
    };
  }, []);

  async function handleUpload(event) {
    event.preventDefault();
    if (!form.resume) {
      setMessage("Choose a resume file first.");
      return;
    }

    setLoading("upload");
    setMessage("");

    try {
      const data = new FormData();
      Object.entries(form).forEach(([key, value]) => {
        if (value) data.append(key, value);
      });
      await api.uploadResume(token, data);
      await refreshDashboard();
      const [builderPayload, checkPayload] = await Promise.all([api.resumeBuilder(token), api.systemCheck(token)]);
      setResumeDraft(builderPayload.data);
      setSystemCheck(checkPayload.data);
      setMessage("Resume connected. Your prep plan is ready to generate.");
    } catch (err) {
      setMessage(err.message);
    } finally {
      setLoading("");
    }
  }

  async function loadResumeBuilder() {
    setLoading("resumeBuilder");
    setMessage("");
    try {
      const payload = await api.resumeBuilder(token);
      setResumeDraft(payload.data);
    } catch (err) {
      setMessage(err.message);
    } finally {
      setLoading("");
    }
  }

  async function loadPrepPlan() {
    setLoading("prep");
    setMessage("");
    try {
      const payload = await api.prepPlan(token);
      setPrepPlan(payload.data);
    } catch (err) {
      setMessage(err.message);
    } finally {
      setLoading("");
    }
  }

  async function startInterview() {
    setLoading("interview");
    setMessage("");
    setReport(null);
    setElapsedSeconds(0);
    void startMedia();
    try {
      const payload = await api.startInterview(token, form.targetRole || summary?.latestProfile?.targetRole || "");
      setInterview({ ...payload.data, transcript: [{ role: "interviewer", text: payload.data.firstQuestion }] });
      speakQuestion(payload.data.firstQuestion, true);
    } catch (err) {
      setMessage(err.message);
    } finally {
      setLoading("");
    }
  }

  async function submitAnswer(event) {
    event.preventDefault();
    await submitAnswerText(answer);
  }

  async function submitAnswerText(answerText) {
    if (!answerText.trim() || !interview || loading === "answer") return;

    const currentAnswer = answerText.trim();
    setAnswer("");
    setLoading("answer");
    setInterview((current) => ({
      ...current,
      transcript: [...current.transcript, { role: "candidate", text: currentAnswer }],
    }));

    try {
      const payload = await api.answerInterview(token, interview.interviewId, currentAnswer);
      if (payload.data.nextQuestion) {
        setInterview((current) => ({
          ...current,
          transcript: [...current.transcript, { role: "interviewer", text: payload.data.nextQuestion }],
        }));
        speakQuestion(payload.data.nextQuestion, true);
      } else {
        setMessage("No more questions. End the interview to generate your report.");
      }
    } catch (err) {
      setMessage(err.message);
    } finally {
      setLoading("");
    }
  }

  async function endInterview() {
    if (!interview) return;
    setLoading("end");
    setMessage("");
    try {
      const payload = await api.endInterview(token, interview.interviewId);
      setReport(payload.data);
      setInterview((current) => ({ ...current, status: "completed" }));
      window.speechSynthesis?.cancel();
      stopMedia();
      await refreshDashboard();
      const reportsPayload = await api.interviewReports(token);
      setReports(reportsPayload.data.reports || []);
    } catch (err) {
      setMessage(err.message);
    } finally {
      setLoading("");
    }
  }

  function stopMedia() {
    setMediaStream((stream) => {
      stream?.getTracks().forEach((track) => track.stop());
      return null;
    });
  }

  function toggleTrack(kind) {
    if (!mediaStream) {
      startMedia();
      return;
    }

    mediaStream.getTracks().filter((track) => track.kind === kind).forEach((track) => {
      track.enabled = true;
    });
    setMediaStream(new MediaStream(mediaStream.getTracks()));
  }

  function speakQuestion(text, listenAfter = false) {
    if (!audioEnabled || !text) return;
    if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
      setAudioError("Question audio is not available in this browser.");
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.95;
    utterance.pitch = 1;
    utterance.onstart = () => setAudioError("");
    utterance.onerror = () => setAudioError("Question audio could not play.");
    utterance.onend = () => {
      if (listenAfter && voiceConversation) {
        window.setTimeout(() => startVoiceAnswer(true), 250);
      }
    };
    window.speechSynthesis.speak(utterance);
  }

  function replayLatestQuestion() {
    const latestQuestion = [...(interview?.transcript || [])].reverse().find((turn) => turn.role === "interviewer")?.text;
    speakQuestion(latestQuestion);
  }

  function toggleQuestionAudio() {
    setAudioEnabled((enabled) => {
      const nextEnabled = !enabled;
      if (!nextEnabled) window.speechSynthesis?.cancel();
      return nextEnabled;
    });
  }

  function startVoiceAnswer(autoSubmit = false) {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setAudioError("Voice answers are not available in this browser.");
      return;
    }

    recognitionRef.current?.abort();
    const recognition = new SpeechRecognition();
    recognition.lang = "en-US";
    recognition.interimResults = true;
    recognition.continuous = false;
    recognitionRef.current = recognition;
    setAudioError("");
    setIsListening(true);
    let finalTranscript = "";

    recognition.onresult = (event) => {
      const transcript = Array.from(event.results).map((result) => result[0]?.transcript || "").join(" ");
      finalTranscript = transcript.trim();
      setAnswer(transcript.trim());
    };
    recognition.onerror = () => {
      setAudioError("Voice answer recording could not start.");
      setIsListening(false);
    };
    recognition.onend = () => {
      setIsListening(false);
      if (autoSubmit && finalTranscript) void submitAnswerText(finalTranscript);
    };
    recognition.start();
  }

  function stopVoiceAnswer() {
    recognitionRef.current?.stop();
    setIsListening(false);
  }

  async function runSystemCheck() {
    setLoading("system");
    setMessage("");
    try {
      const payload = await api.systemCheck(token);
      setSystemCheck(payload.data);
    } catch (err) {
      setMessage(err.message);
    } finally {
      setLoading("");
    }
  }

  const profile = summary?.latestProfile;
  const interviewTime = `${String(Math.floor(elapsedSeconds / 60)).padStart(2, "0")}:${String(elapsedSeconds % 60).padStart(2, "0")}`;

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4 lg:px-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-violet-600">PrepPilot Dashboard</p>
            <h1 className="text-2xl font-extrabold text-gray-900">Hi, {summary?.user?.name || user?.name || "there"}</h1>
          </div>
          <button onClick={onLogout} className="inline-flex items-center gap-2 rounded-xl border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50">
            <LogOut size={16} /> Log out
          </button>
        </div>
      </header>

      <main className="mx-auto grid max-w-7xl gap-6 px-6 py-8 lg:grid-cols-[380px_1fr] lg:px-8">
        <section className="space-y-6">
          <form onSubmit={handleUpload} className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
            <div className="mb-5 flex items-center gap-3">
              <div className="rounded-xl bg-violet-50 p-2 text-violet-600"><Upload size={20} /></div>
              <div>
                <h2 className="font-bold text-gray-900">Resume profile</h2>
                <p className="text-sm text-gray-500">{summary?.hasResume ? "Resume is connected" : "Upload to unlock prep"}</p>
              </div>
            </div>

            <div className="space-y-3">
              <input
                type="file"
                accept=".pdf,.doc,.docx,.txt"
                onChange={(event) => setForm((current) => ({ ...current, resume: event.target.files?.[0] || null }))}
                className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
              />
              <input className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" placeholder="Target role" value={form.targetRole} onChange={(event) => setForm((current) => ({ ...current, targetRole: event.target.value }))} />
              {roles.length > 0 && (
                <select className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" value={form.targetRole} onChange={(event) => setForm((current) => ({ ...current, targetRole: event.target.value }))}>
                  <option value="">Choose job role</option>
                  {roles.map((role) => <option key={role.id} value={role.title}>{role.title}</option>)}
                </select>
              )}
              <input className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" placeholder="Tech stacks, comma separated" value={form.techStacks} onChange={(event) => setForm((current) => ({ ...current, techStacks: event.target.value }))} />
              <input className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" placeholder="Previous roles, comma separated" value={form.previousRoles} onChange={(event) => setForm((current) => ({ ...current, previousRoles: event.target.value }))} />
              <div className="grid grid-cols-2 gap-3">
                <input className="rounded-xl border border-gray-200 px-3 py-2 text-sm" type="number" min="0" placeholder="Years" value={form.yearsOfExperience} onChange={(event) => setForm((current) => ({ ...current, yearsOfExperience: event.target.value }))} />
                <select className="rounded-xl border border-gray-200 px-3 py-2 text-sm" value={form.seniorityLevel} onChange={(event) => setForm((current) => ({ ...current, seniorityLevel: event.target.value }))}>
                  <option value="junior">Junior</option>
                  <option value="mid">Mid</option>
                  <option value="senior">Senior</option>
                </select>
              </div>
              <textarea className="min-h-24 w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" placeholder="Optional resume text for stronger parsing" value={form.resumeText} onChange={(event) => setForm((current) => ({ ...current, resumeText: event.target.value }))} />
            </div>

            <button disabled={loading === "upload"} className="btn-primary mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold text-white disabled:opacity-60">
              {loading === "upload" ? <Loader2 size={16} className="animate-spin" /> : <FileText size={16} />} Save resume
            </button>
          </form>

          {profile && (
            <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
              <h2 className="mb-3 font-bold text-gray-900">Detected profile</h2>
              <div className="space-y-2 text-sm text-gray-600">
                <p><span className="font-semibold text-gray-800">Role:</span> {profile.targetRole || "Not set"}</p>
                <p><span className="font-semibold text-gray-800">Level:</span> {profile.seniorityLevel || "Not set"}</p>
                <p><span className="font-semibold text-gray-800">Stacks:</span> {profile.techStacks?.join(", ") || "Not set"}</p>
              </div>
            </div>
          )}

          <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-blue-50 p-2 text-blue-600"><ShieldCheck size={20} /></div>
                <div>
                  <h2 className="font-bold text-gray-900">Mock system check</h2>
                  <p className="text-sm text-gray-500">{systemCheck?.status === "ready" ? "All systems ready" : "Check app readiness"}</p>
                </div>
              </div>
              <button onClick={runSystemCheck} className="rounded-xl border border-gray-200 px-3 py-2 text-sm font-semibold text-gray-700">
                {loading === "system" ? <Loader2 size={16} className="animate-spin" /> : "Run"}
              </button>
            </div>
            <div className="space-y-2">
              {(systemCheck?.checks || []).map((check) => (
                <p key={check.name} className="flex items-center justify-between gap-3 rounded-xl bg-gray-50 px-3 py-2 text-sm">
                  <span className="font-semibold text-gray-700">{check.name}</span>
                  <span className={check.status === "pass" ? "text-green-700" : "text-amber-700"}>{check.status}</span>
                </p>
              ))}
            </div>
          </div>
        </section>

        <section className="space-y-6">
          {message && <p className="rounded-2xl border border-violet-100 bg-violet-50 px-4 py-3 text-sm font-semibold text-violet-700">{message}</p>}

          <div className="grid gap-4 md:grid-cols-3">
            <Metric label="Resume" value={summary?.hasResume ? "Ready" : "Missing"} />
            <Metric label="Interviews" value={summary?.interviews?.length || 0} />
            <Metric label="Best score" value={summary?.interviews?.find((item) => item.score)?.score || "-"} />
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-bold text-gray-900">Prep plan</h2>
                <p className="text-sm text-gray-500">Generated from your uploaded resume profile.</p>
              </div>
              <button onClick={loadPrepPlan} disabled={!summary?.hasResume || loading === "prep"} className="inline-flex items-center gap-2 rounded-xl border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 disabled:opacity-50">
                {loading === "prep" ? <Loader2 size={16} className="animate-spin" /> : <BarChart3 size={16} />} Generate
              </button>
            </div>
            {prepPlan ? <QuestionList plan={prepPlan} /> : <p className="text-sm text-gray-500">Upload a resume, then generate your role-specific checklist.</p>}
          </div>

          <div className="grid gap-6 xl:grid-cols-2">
            <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-bold text-gray-900">Resume builder</h2>
                  <p className="text-sm text-gray-500">Build a role-ready resume draft from your profile.</p>
                </div>
                <button onClick={loadResumeBuilder} disabled={!summary?.hasResume || loading === "resumeBuilder"} className="inline-flex items-center gap-2 rounded-xl border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 disabled:opacity-50">
                  {loading === "resumeBuilder" ? <Loader2 size={16} className="animate-spin" /> : <FileCheck size={16} />} Build
                </button>
              </div>
              {resumeDraft ? <ResumeDraft draft={resumeDraft} /> : <p className="text-sm text-gray-500">Upload a resume profile, then generate a clean draft.</p>}
            </div>

            <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
              <div className="mb-4 flex items-center gap-3">
                <div className="rounded-xl bg-indigo-50 p-2 text-indigo-600"><Briefcase size={18} /></div>
                <div>
                  <h2 className="font-bold text-gray-900">Job roles integration</h2>
                  <p className="text-sm text-gray-500">Role tracks used by prep and interviews.</p>
                </div>
              </div>
              <div className="grid gap-2">
                {roles.slice(0, 5).map((role) => (
                  <button key={role.id} onClick={() => setForm((current) => ({ ...current, targetRole: role.title, techStacks: role.stacks.join(", ") }))} className="rounded-xl bg-gray-50 px-4 py-3 text-left text-sm text-gray-700 hover:bg-violet-50">
                    <span className="font-bold text-gray-900">{role.title}</span>
                    <span className="mt-1 block text-gray-500">{role.stacks.join(", ")}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-bold text-gray-900">Mock interview</h2>
                <p className="text-sm text-gray-500">Start a backend-powered interview session.</p>
              </div>
              <div className="flex gap-2">
                <button onClick={startInterview} disabled={!summary?.hasResume || loading === "interview"} className="btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
                  {loading === "interview" ? <Loader2 size={16} className="animate-spin" /> : <Play size={16} />} Start
                </button>
                <button onClick={endInterview} disabled={!interview || interview.status === "completed" || loading === "end"} className="rounded-xl border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 disabled:opacity-50">
                  End
                </button>
              </div>
            </div>

            {interview && (
              <div className="mb-5 overflow-hidden rounded-2xl border border-gray-200 bg-gray-950 text-white">
                <div className="flex flex-col gap-3 border-b border-white/10 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-violet-300">Live simulation</p>
                    <p className="text-sm text-white/70">{interview.roleTarget || profile?.targetRole || "Mock interview"}</p>
                  </div>
                  <p className="rounded-full bg-white/10 px-3 py-1 text-sm font-bold tabular-nums">{interviewTime}</p>
                </div>

                <div className="grid gap-px bg-white/10 lg:grid-cols-2">
                  <div className="min-h-56 bg-gray-900 p-4">
                    <div className="flex h-full min-h-48 flex-col justify-between rounded-xl bg-gradient-to-br from-indigo-900 to-gray-900 p-4">
                      <p className="text-sm font-semibold text-white/80">AI interviewer</p>
                      <div className="flex flex-1 items-center justify-center">
                        <div className="rounded-full bg-white/10 p-6">
                          <UserRound size={54} className="text-white/80" />
                        </div>
                      </div>
                      <p className="text-xs text-white/60">Listening for structured, specific answers</p>
                    </div>
                  </div>

                  <div className="min-h-56 bg-gray-900 p-4">
                    <div className="relative h-full min-h-48 overflow-hidden rounded-xl bg-gray-800">
                      {mediaStream && isCameraOn ? (
                        <video ref={videoRef} autoPlay muted playsInline className="h-full w-full object-cover" />
                      ) : (
                        <div className="flex h-full min-h-48 flex-col items-center justify-center gap-3 text-white/60">
                          <VideoOff size={44} />
                          <p className="text-sm font-semibold">Camera off</p>
                        </div>
                      )}
                      <div className="absolute bottom-3 left-3 rounded-full bg-black/50 px-3 py-1 text-xs font-semibold">You</div>
                    </div>
                  </div>
                </div>

                <div className="grid gap-3 px-4 py-3 xl:grid-cols-[1fr_auto] xl:items-center">
                  <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
                    <button type="button" onClick={toggleQuestionAudio} className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2 text-sm font-semibold hover:bg-white/15">
                      {audioEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />} Audio
                    </button>
                    <button type="button" onClick={replayLatestQuestion} className="rounded-xl bg-white/10 px-3 py-2 text-sm font-semibold hover:bg-white/15">
                      Replay question
                    </button>
                    <button type="button" onClick={() => setVoiceConversation((enabled) => !enabled)} disabled={!supportsVoiceAnswer} className={`rounded-xl px-3 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50 ${voiceConversation ? "bg-violet-500 text-white" : "bg-white/10 hover:bg-white/15"}`}>
                      Voice conversation
                    </button>
                    <button type="button" onClick={() => toggleTrack("audio")} className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2 text-sm font-semibold hover:bg-white/15">
                      {isMicOn ? <Mic size={16} /> : <MicOff size={16} />} Keep mic live
                    </button>
                    <button type="button" onClick={() => toggleTrack("video")} className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2 text-sm font-semibold hover:bg-white/15">
                      {isCameraOn ? <Video size={16} /> : <VideoOff size={16} />} Keep camera live
                    </button>
                    {!mediaStream && (
                      <button type="button" onClick={startMedia} className="rounded-xl bg-white/10 px-3 py-2 text-sm font-semibold hover:bg-white/15">
                        Resume media
                      </button>
                    )}
                  </div>
                  <p className="text-xs text-white/50">
                    {audioError || mediaError || (!supportsVoiceAnswer ? "Auto answer needs browser speech recognition support." : voiceConversation ? "Interviewer speaks, then listens for your answer automatically." : "Questions play aloud; answer below or use voice answer.")}
                  </p>
                </div>
              </div>
            )}

            {interview?.transcript?.length > 0 && (
              <div className="space-y-3">
                <div className="max-h-80 space-y-3 overflow-y-auto rounded-xl bg-gray-50 p-4">
                  {interview.transcript.map((turn, index) => (
                    <div key={`${turn.role}-${index}`} className={turn.role === "candidate" ? "text-right" : "text-left"}>
                      <p className="text-xs font-bold uppercase tracking-wide text-gray-400">{turn.role === "candidate" ? "You" : "Interviewer"}</p>
                      <p className={`mt-1 inline-block rounded-xl px-4 py-2 text-sm ${turn.role === "candidate" ? "bg-violet-600 text-white" : "bg-white text-gray-700"}`}>
                        {turn.text}
                      </p>
                    </div>
                  ))}
                </div>
                {interview.status !== "completed" && (
                  <form onSubmit={submitAnswer} className="grid gap-2 sm:grid-cols-[1fr_auto_auto_auto]">
                    <input className="min-w-0 rounded-xl border border-gray-200 px-4 py-3 text-sm" value={answer} onChange={(event) => setAnswer(event.target.value)} placeholder={isListening ? "Listening..." : "Type or speak your answer"} />
                    <button type="button" disabled={!supportsVoiceAnswer} onClick={isListening ? stopVoiceAnswer : () => startVoiceAnswer(false)} className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50 ${isListening ? "bg-red-500 text-white" : "border border-gray-200 text-gray-700"}`}>
                      {isListening ? <MicOff size={17} /> : <Mic size={17} />}
                      <span>{isListening ? "Stop" : "Speak"}</span>
                    </button>
                    <button type="button" disabled={!supportsVoiceAnswer || isListening} onClick={() => startVoiceAnswer(true)} className="inline-flex items-center justify-center gap-2 rounded-xl border border-violet-200 px-4 py-3 text-sm font-semibold text-violet-700 disabled:cursor-not-allowed disabled:opacity-50">
                      <Mic size={17} />
                      <span>Auto answer</span>
                    </button>
                    <button className="btn-primary inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-white">
                      <Send size={17} />
                      <span>Send</span>
                    </button>
                  </form>
                )}
              </div>
            )}

            {report && (
              <div className="mt-5 rounded-xl bg-green-50 p-4">
                <p className="font-bold text-green-800">Overall score: {report.overallScore}%</p>
                <p className="mt-1 text-sm text-green-700">{report.verdict}</p>
                <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-green-700">
                  {report.feedback?.map((item) => <li key={item}>{item}</li>)}
                </ul>
              </div>
            )}
          </div>

          <div className="grid gap-6 xl:grid-cols-2">
            <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
              <div className="mb-4 flex items-center gap-3">
                <div className="rounded-xl bg-amber-50 p-2 text-amber-600"><Building2 size={18} /></div>
                <div>
                  <h2 className="font-bold text-gray-900">Top company questions</h2>
                  <p className="text-sm text-gray-500">Practice questions for common company rounds.</p>
                </div>
              </div>
              <div className="space-y-3">
                {companies.slice(0, 5).map((company) => (
                  <div key={company.company} className="rounded-xl bg-gray-50 p-4">
                    <p className="font-bold text-gray-900">{company.company}</p>
                    <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-gray-600">
                      {company.questions.slice(0, 2).map((question) => <li key={question}>{question}</li>)}
                    </ul>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
              <div className="mb-4 flex items-center gap-3">
                <div className="rounded-xl bg-green-50 p-2 text-green-600"><ClipboardCheck size={18} /></div>
                <div>
                  <h2 className="font-bold text-gray-900">Interview reports</h2>
                  <p className="text-sm text-gray-500">Completed mock interview feedback.</p>
                </div>
              </div>
              {reports.length > 0 ? (
                <div className="space-y-3">
                  {reports.slice(0, 4).map((item) => (
                    <div key={item.interviewId} className="rounded-xl bg-gray-50 p-4">
                      <div className="flex items-center justify-between gap-3">
                        <p className="font-bold text-gray-900">{item.roleTarget}</p>
                        <p className="text-sm font-bold text-green-700">{item.overallScore}%</p>
                      </div>
                      <p className="mt-1 text-sm text-gray-600">{item.verdict}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-gray-500">Complete a mock interview to create a report.</p>
              )}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

function ResumeDraft({ draft }) {
  return (
    <div className="space-y-4 text-sm text-gray-700">
      <div className="rounded-xl bg-gray-50 p-4">
        <p className="font-bold text-gray-900">{draft.candidate}</p>
        <p className="text-gray-600">{draft.headline}</p>
      </div>
      <div>
        <p className="mb-2 font-bold text-gray-900">Summary</p>
        <ul className="list-disc space-y-1 pl-5">
          {draft.summary?.map((item) => <li key={item}>{item}</li>)}
        </ul>
      </div>
      <div>
        <p className="mb-2 font-bold text-gray-900">Skills</p>
        <div className="flex flex-wrap gap-2">
          {draft.skills?.map((skill) => <span key={skill} className="rounded-lg bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-700">{skill}</span>)}
        </div>
      </div>
      <div>
        <p className="mb-2 font-bold text-gray-900">Improvements</p>
        <ul className="list-disc space-y-1 pl-5">
          {draft.improvements?.map((item) => <li key={item}>{item}</li>)}
        </ul>
      </div>
    </div>
  );
}

function Metric({ label, value }) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
      <p className="text-sm font-semibold text-gray-500">{label}</p>
      <p className="mt-2 text-2xl font-extrabold text-gray-900">{value}</p>
    </div>
  );
}

function QuestionList({ plan }) {
  const items = [
    ...(plan.technicalQuestions || []),
    ...(plan.behavioralQuestions || []),
    ...(plan.systemDesignQuestions || []),
    ...(plan.studyChecklist || []),
  ];

  return (
    <ul className="grid gap-2 md:grid-cols-2">
      {items.slice(0, 10).map((item) => (
        <li key={item} className="rounded-xl bg-gray-50 px-4 py-3 text-sm text-gray-700">{item}</li>
      ))}
    </ul>
  );
}
