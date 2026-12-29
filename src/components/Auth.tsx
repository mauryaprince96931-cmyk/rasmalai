
import React, { useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { UserPlus, Trash2, Key, User as UserIcon, AlertCircle, CheckCircle2, Heart, Lock, LockOpen } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { User } from '../types';
import { auth } from '@/lib/firebase';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { findUserByNameAndPass } from '@/lib/db';

const errorText = (code?: string) => {
  if (code === 'auth/network-request-failed') return 'No connection. Check your internet and try again.';
  if (code === 'auth/invalid-email') return 'That email doesn’t look right.';
  if (code === 'auth/invalid-credential') return 'Email or passcode doesn’t match.';
  return 'Couldn’t sign in. Please try again.';
};

const TRAIL = ['💖', '🌸', '✨', '🎀'];

type Bit = { key: number; x: number; y: number; icon: string };

// Envelope: wiggles while waiting, then seal cracks, flap flips, letter rises, hearts burst
const Envelope = ({ opening, onOpen }: { opening: boolean; onOpen: () => void }) => (
  <motion.div
    animate={opening ? { y: [0, 14, -6, 40], scale: [1, 0.94, 1.06, 1] } : { y: [0, -10, 0], rotate: [-2, 2, -2] }}
    transition={opening ? { duration: 2.1, times: [0, 0.1, 0.25, 1] } : { duration: 3, repeat: Infinity, ease: 'easeInOut' }}
    className="relative mt-24 h-52"
    style={{ perspective: 900 }}
  >
    <div className="absolute inset-0 rounded-3xl bg-accent shadow-premium" />

    <motion.div
      className="absolute inset-x-4 top-3 z-10 flex h-44 flex-col items-center rounded-2xl border-2 border-dashed border-primary/50 bg-white pt-5 shadow-soft"
      animate={opening ? { y: -130, rotate: [0, -4, 3, 0], scale: 1.05 } : { y: 0 }}
      transition={{ delay: 0.75, duration: 0.9, ease: [0.34, 1.56, 0.64, 1] }}
    >
      <span className="text-gradient font-heading text-2xl font-extrabold">Just for you</span>
      <span className="mt-1 text-3xl">🥺💗</span>
    </motion.div>

    <div className="absolute inset-0 z-20 rounded-3xl bg-secondary" style={{ clipPath: 'polygon(0 0, 50% 55%, 100% 0, 100% 100%, 0 100%)' }} />

    <motion.div
      className="absolute inset-x-0 top-0 h-32 origin-top bg-primary"
      style={{ clipPath: 'polygon(0 0, 100% 0, 50% 100%)' }}
      initial={{ rotateX: 0, zIndex: 30 }}
      animate={opening ? { rotateX: 180, zIndex: 0 } : {}}
      transition={{ delay: 0.3, duration: 0.55, ease: 'easeInOut', zIndex: { delay: 0.55, duration: 0 } }}
    />

    <motion.button
      type="button"
      aria-label="Break the seal and open the envelope"
      onClick={onOpen}
      whileTap={{ scale: 0.85 }}
      className="absolute left-1/2 top-32 z-40 -ml-10 -mt-10 h-20 w-20"
    >
      {!opening && <span className="absolute inset-0 animate-ping rounded-full bg-accent/40 motion-reduce:hidden" />}
      {[-1, 1].map((side) => (
        <motion.span
          key={side}
          className="absolute inset-0 flex items-center justify-center rounded-full border-4 border-dashed border-white/50 bg-accent shadow-premium"
          style={{ clipPath: side < 0 ? 'inset(0 50% 0 0)' : 'inset(0 0 0 50%)' }}
          animate={opening ? { x: side * 70, y: 90, rotate: side * 140, opacity: 0 } : {}}
          transition={{ duration: 0.7, ease: 'easeIn' }}
        >
          <Heart className="h-9 w-9 fill-white text-white" />
        </motion.span>
      ))}
    </motion.button>

    {opening &&
      Array.from({ length: 16 }, (_, i) => {
        const angle = (i / 16) * Math.PI * 2;
        const reach = i % 2 ? 190 : 130;
        return (
          <motion.span
            key={i}
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-12 z-50 -ml-3 text-2xl"
            initial={{ opacity: 0, scale: 0 }}
            animate={{ x: Math.cos(angle) * reach, y: Math.sin(angle) * reach, opacity: [0, 1, 0], scale: 1.4, rotate: i * 40 }}
            transition={{ delay: 0.85, duration: 1.2, ease: 'easeOut' }}
          >
            {TRAIL[i % TRAIL.length]}
          </motion.span>
        );
      })}
  </motion.div>
);

// Little bear: gentle idle bob/blink/ear wiggle, eyes follow typing, paws cover them for the secret code
const Bear = ({ hiding, look }: { hiding: boolean; look: number }) => (
  <motion.div
    className="relative z-10 mx-auto -mb-5 h-24 w-32"
    animate={{ y: [0, -2.5, 0], rotate: [-1, 1, -1] }}
    transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut' }}
    aria-hidden="true"
  >
    <svg viewBox="0 0 120 90" className="h-full w-full overflow-visible">
      <motion.g
        style={{ transformBox: 'fill-box', transformOrigin: 'center bottom' }}
        animate={{ rotate: [0, 0, -6, 2, 0] }}
        transition={{ duration: 5.5, times: [0, 0.82, 0.88, 0.94, 1], repeat: Infinity, ease: 'easeInOut' }}
      >
        <circle cx="30" cy="22" r="15" fill="#c98f6b" />
        <circle cx="30" cy="22" r="7" fill="#f7a0b8" />
      </motion.g>
      <motion.g
        style={{ transformBox: 'fill-box', transformOrigin: 'center bottom' }}
        animate={{ rotate: [0, 0, 6, -2, 0] }}
        transition={{ duration: 5.5, delay: 0.15, times: [0, 0.82, 0.88, 0.94, 1], repeat: Infinity, ease: 'easeInOut' }}
      >
        <circle cx="90" cy="22" r="15" fill="#c98f6b" />
        <circle cx="90" cy="22" r="7" fill="#f7a0b8" />
      </motion.g>
      <ellipse cx="60" cy="50" rx="42" ry="37" fill="#d9a27e" />
      <ellipse cx="60" cy="63" rx="19" ry="15" fill="#f6dcc6" />
      <motion.g animate={{ x: look }} transition={{ type: 'spring', stiffness: 220, damping: 20 }}>
        <motion.g
          style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
          animate={{ scaleY: hiding ? 1 : [1, 1, 0.1, 1, 1] }}
          transition={hiding ? { duration: 0.1 } : { duration: 4.2, times: [0, 0.91, 0.95, 0.98, 1], repeat: Infinity }}
        >
          <circle cx="44" cy="44" r="4.5" fill="#4a2f35" />
          <circle cx="76" cy="44" r="4.5" fill="#4a2f35" />
        </motion.g>
      </motion.g>
      <ellipse cx="60" cy="58" rx="6" ry="4.5" fill="#4a2f35" />
      <path d="M52 68 Q60 74 68 68" fill="none" stroke="#4a2f35" strokeWidth="2.5" strokeLinecap="round" />
      {[[24, 44], [96, 76]].map(([rest]) => (
        <motion.circle key={rest} r="14" fill="#c98f6b" initial={false}
          animate={{ cx: hiding ? (rest < 60 ? 43 : 77) : (rest < 60 ? 24 : 96), cy: hiding ? 45 : 86 }}
          transition={{ type: 'spring', stiffness: 260, damping: 20 }} />
      ))}
    </svg>
  </motion.div>
);

const field = 'stitched-input !rounded-full !text-text-dark h-14 px-5 text-center text-base font-semibold';

export const LoginScreen = ({ onUserLogin }: { onUserLogin: (user: User) => void }) => {
  const [admin, setAdmin] = useState(false);
  const [id, setId] = useState('');
  const [pass, setPass] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [stage, setStage] = useState<'sealed' | 'opening' | 'open'>('sealed');
  const [hiding, setHiding] = useState(false);
  const [lock, setLock] = useState<'shut' | 'wrong' | 'open'>('shut');
  const [bits, setBits] = useState<Bit[]>([]);
  const nextKey = useRef(0);

  const drop = (x: number, y: number) => {
    const key = nextKey.current++;
    setBits((b) => [...b.slice(-20), { key, x, y, icon: TRAIL[key % TRAIL.length] }]);
  };

  const openEnvelope = () => {
    if (stage !== 'sealed') return;
    setStage('opening');
    setTimeout(() => setStage('open'), 2300);
  };

  const fail = (message: string) => {
    setError(message);
    setLock('wrong');
    setTimeout(() => setLock('shut'), 600);
  };

  // Hold the padlock for 2 seconds to open admin login
  const hold = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const startHold = () => {
    hold.current = setTimeout(() => {
      if (!admin) switchMode();
    }, 2000);
  };
  const endHold = () => clearTimeout(hold.current);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!id.trim() || !pass) {
      setError(admin ? 'Enter your email and passcode.' : 'Enter your name and secret code.');
      return;
    }
    setBusy(true);
    try {
      if (admin) {
        await signInWithEmailAndPassword(auth, id.trim(), pass);
        setLock('open');
      } else {
        const user = await findUserByNameAndPass(id.trim(), pass);
        if (user) {
          setLock('open');
          await new Promise((r) => setTimeout(r, 900));
          onUserLogin(user);
        } else fail('Hmm, that code doesn’t open this note. Try again 🥺');
      }
    } catch (err: any) {
      fail(errorText(err?.code));
    } finally {
      setBusy(false);
    }
  };

  const switchMode = () => {
    setAdmin(!admin);
    setId('');
    setPass('');
    setError('');
    setHiding(false);
  };

  return (
    <main
      className="relative z-10 flex min-h-screen w-full flex-col items-center justify-center px-5 py-6"
      onPointerDown={(e) => {
        if (!(e.target as HTMLElement).closest('button, input, .scrapbook-card, p')) drop(e.clientX, e.clientY);
      }}
    >
      {bits.map((b) => (
        <motion.span
          key={b.key}
          aria-hidden="true"
          initial={{ opacity: 1, y: 0, scale: 0.5 }}
          animate={{ opacity: 0, y: -90, scale: 1.3 }}
          transition={{ duration: 1.1, ease: 'easeOut' }}
          onAnimationComplete={() => setBits((all) => all.filter((i) => i.key !== b.key))}
          className="pointer-events-none fixed z-50 text-2xl"
          style={{ left: b.x - 12, top: b.y - 16 }}
        >
          {b.icon}
        </motion.span>
      ))}

      <AnimatePresence mode="wait">
        {stage !== 'open' ? (
          <motion.div key="envelope" exit={{ opacity: 0, y: 60 }} className="w-full max-w-xs text-center">
            <Envelope opening={stage === 'opening'} onOpen={openEnvelope} />
            <p className="mx-auto mt-5 font-bold text-muted-foreground">Tap the seal to open 💌</p>
          </motion.div>
        ) : (
          <motion.div
            key="card"
            initial={{ opacity: 0, y: 80 }}
            animate={{ opacity: 1, y: 0 }}
            className="w-full max-w-sm"
          >
            <Bear hiding={hiding} look={Math.min(id.length, 14) - (id ? 7 : 0)} />
            <div className="scrapbook-card !px-6 !pt-8 !pb-6 text-center">
              <h1 className="text-gradient text-3xl font-heading font-extrabold">
                {admin ? 'Keeper’s key' : 'A little note for you'}
              </h1>
              {!admin && (
                <p className="mx-auto mt-2 font-semibold text-muted-foreground">
                  Tell me it’s really you, cutie 💌
                </p>
              )}

              <form onSubmit={submit} className="mt-7 space-y-3" noValidate>
                <Input
                  aria-label={admin ? 'Admin email' : 'Your name'}
                  placeholder={admin ? 'Admin email' : 'Your name'}
                  type={admin ? 'email' : 'text'}
                  autoComplete={admin ? 'email' : 'username'}
                  autoCapitalize="none"
                  spellCheck={false}
                  value={id}
                  onChange={(e) => setId(e.target.value)}
                  className={field}
                />
                <Input
                  aria-label={admin ? 'Admin passcode' : 'Secret code'}
                  placeholder={admin ? 'Admin passcode' : 'Secret code'}
                  type="password"
                  autoComplete="current-password"
                  value={pass}
                  onChange={(e) => setPass(e.target.value)}
                  onFocus={() => setHiding(true)}
                  onBlur={() => setHiding(false)}
                  className={field}
                />

                {error && (
                  <p role="alert" className="mx-auto text-sm font-bold text-accent">{error}</p>
                )}

                <motion.div
                  aria-hidden="true"
                  animate={{ x: lock === 'wrong' ? [0, -10, 10, -7, 7, 0] : 0, scale: lock === 'open' ? 1.35 : 1 }}
                  onPointerDown={startHold}
                  onPointerUp={endHold}
                  onPointerLeave={endHold}
                  onPointerCancel={endHold}
                  onContextMenu={(e) => e.preventDefault()}
                  className="mx-auto flex w-12 touch-none select-none justify-center text-accent"
                >
                  {lock === 'open' ? <LockOpen className="h-7 w-7" /> : <Lock className="h-7 w-7" />}
                </motion.div>

                <Button
                  type="submit"
                  disabled={busy}
                  className="pill-button bg-premium-gradient !rounded-full h-14 w-full text-lg font-bold"
                >
                  {busy ? 'Opening… ✨' : admin ? 'Sign in 🎀' : 'Open my note 💖'}
                </Button>
              </form>

              {admin && (
                <button
                  type="button"
                  onClick={switchMode}
                  className="mt-4 min-h-11 rounded-full px-4 text-sm font-bold text-muted-foreground focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
                >
                  Back to my note
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
};

export const AdminPanel = ({ users, onCreateUser, onEnterBuilder, onDeleteUser }: { users: User[], onCreateUser: (n: string, p: string) => void, onEnterBuilder: (u: User) => void, onDeleteUser: (id: string) => void }) => {
  const [name, setName] = useState('');
  const [pass, setPass] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [userToDelete, setUserToDelete] = useState<User | null>(null);
  const [userToManage, setUserToManage] = useState<User | null>(null);
  const [managePass, setManagePass] = useState('');
  const [manageError, setManageError] = useState('');
  const [revealedPasswords, setRevealedPasswords] = useState<Record<string, boolean>>({});

  const closeManageModal = () => {
    setUserToManage(null);
    setManagePass('');
    setManageError('');
  };

  const handleConfirmManage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!userToManage) return;
    if (managePass === userToManage.passcode) {
      const target = userToManage;
      closeManageModal();
      onEnterBuilder(target);
    } else {
      setManageError("Incorrect passcode.");
    }
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const trimmedName = name.trim();
    const trimmedPass = pass.trim();

    // 1. Block Empty
    if (!trimmedName || !trimmedPass) {
      setError("Enter a username and passcode.");
      return;
    }

    // 2. Min Length
    if (trimmedName.length < 2) {
      setError("Username must be at least 2 characters.");
      return;
    }
    if (trimmedPass.length < 4) {
      setError("Passcode must be at least 4 characters.");
      return;
    }

    // 3. Duplicate Check
    const exists = users.some(u => u.name.toLowerCase() === trimmedName.toLowerCase());
    if (exists) {
      setError("A user with that name already exists.");
      return;
    }

    // 4. Create
    onCreateUser(trimmedName, trimmedPass);
    setSuccess("User created.");
    setName('');
    setPass('');
    
    // Clear success after a delay
    setTimeout(() => setSuccess(''), 3000);
  };

  const confirmDelete = () => {
    if (userToDelete) {
      onDeleteUser(userToDelete.id);
      setUserToDelete(null);
      setSuccess(`Deleted "${userToDelete.name}".`);
      setTimeout(() => setSuccess(''), 3000);
    }
  };

  return (
    <div className="p-4 md:p-6 space-y-6 max-w-4xl mx-auto">
      {/* Manage Confirmation Modal */}
      <AnimatePresence>
        {userToManage && (
          <div className="fixed inset-0 z-[6000] w-screen h-screen">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={closeManageModal}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            <div className="relative w-full h-full flex items-center justify-center overflow-y-auto p-4">
              <motion.form
                onSubmit={handleConfirmManage}
                initial={{ scale: 0.9, opacity: 0, y: 20 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.9, opacity: 0, y: 20 }}
                className="relative bg-white p-8 rounded-[32px] shadow-premium max-w-sm w-full space-y-6 border border-white/50"
              >
                <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto">
                  <Key className="w-8 h-8 text-primary" />
                </div>

                <div className="space-y-1 text-center">
                  <h3 className="text-2xl font-heading font-extrabold text-[#b83254]">
                    Enter &ldquo;{userToManage.name}&rdquo; Passcode
                  </h3>
                  <p className="text-muted-foreground text-sm">
                    Enter this account&apos;s passcode to open the builder.
                  </p>
                </div>

                <Input
                  type="password"
                  autoFocus
                  placeholder="Passcode"
                  value={managePass}
                  onChange={e => {
                    setManagePass(e.target.value);
                    if (manageError) setManageError('');
                  }}
                  className="rounded-full h-12 text-center"
                />

                {manageError && (
                  <p className="text-accent text-xs font-bold text-center">{manageError}</p>
                )}

                <div className="flex gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={closeManageModal}
                    className="flex-1 rounded-full h-12 font-bold"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    className="flex-1 rounded-full h-12 font-bold bg-premium-gradient"
                  >
                    Open builder
                  </Button>
                </div>
              </motion.form>
            </div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {userToDelete && (
          <div className="fixed inset-0 z-[6000] w-screen h-screen">
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }} 
              onClick={() => setUserToDelete(null)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            <div className="relative w-full h-full flex items-center justify-center overflow-y-auto p-4">
              <motion.div 
                initial={{ scale: 0.9, opacity: 0, y: 20 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.9, opacity: 0, y: 20 }}
                className="relative bg-white p-8 rounded-[32px] shadow-premium max-w-sm w-full text-center space-y-6 border border-white/50"
              >
              <div className="w-20 h-20 bg-accent/10 rounded-full flex items-center justify-center mx-auto">
                <Trash2 className="w-10 h-10 text-accent" />
              </div>
              <div className="space-y-2">
                <h3 className="text-2xl font-heading font-extrabold text-[#b83254]">Delete User?</h3>
                <p className="text-muted-foreground font-medium">
                  This will permanently remove <span className="text-accent font-bold">"{userToDelete.name}"</span> and all their created content. This action cannot be undone.
                </p>
              </div>
              <div className="flex gap-3">
                <Button 
                  variant="outline" 
                  onClick={() => setUserToDelete(null)}
                  className="flex-1 rounded-full h-12 font-bold"
                >
                  Cancel
                </Button>
                <Button 
                  onClick={confirmDelete}
                  className="flex-1 rounded-full h-12 font-bold bg-red-500 hover:bg-red-600 text-white flex items-center justify-center gap-2"
                >
                  <Trash2 className="w-4 h-4" />
                  Delete
                </Button>
              </div>
            </motion.div>
          </div>
        </div>
        )}
      </AnimatePresence>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-heading font-extrabold text-gradient">Admin Dashboard</h1>
      </div>

      <div className="max-w-sm mx-auto w-full">
        <Card className="scrapbook-card border-none shadow-premium overflow-hidden">
          <CardHeader className="bg-premium-gradient text-white pb-3 pt-5 px-5">
            <CardTitle className="flex items-center gap-2 text-xl">
              <UserPlus className="w-5 h-5" />
              Create New Cutie
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4">
            <form onSubmit={handleCreate} className="space-y-3">
              <div className="grid grid-cols-1 gap-3">
                <div className="space-y-1.5">
                  <div className="relative">
                    <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input 
                      placeholder="New Username" 
                      value={name} 
                      onChange={e => setName(e.target.value)}
                      className={cn("pl-10", error && !name.trim() && "border-accent")}
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <div className="relative">
                    <Key className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input 
                      placeholder="New Passcode" 
                      value={pass} 
                      onChange={e => setPass(e.target.value)}
                      className={cn("pl-10", error && !pass.trim() && "border-accent")}
                    />
                  </div>
                </div>
              </div>

              {error && (
                <motion.div 
                  initial={{ opacity: 0, y: -5 }} 
                  animate={{ opacity: 1, y: 0 }} 
                  className="bg-accent/10 border border-accent/20 p-2 rounded-xl flex items-center gap-2 text-accent text-[11px] font-bold"
                >
                  <AlertCircle className="w-3.5 h-3.5" />
                  {error}
                </motion.div>
              )}

              {success && (
                <motion.div 
                  initial={{ opacity: 0, y: -5 }} 
                  animate={{ opacity: 1, y: 0 }} 
                  className="bg-highlight/10 border border-highlight/20 p-2 rounded-xl flex items-center gap-2 text-highlight text-[11px] font-bold"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {success}
                </motion.div>
              )}

              <Button 
                type="submit" 
                className="pill-button w-full bg-premium-gradient font-bold h-10 text-sm"
                disabled={!name.trim() || !pass.trim()}
              >
                Add user
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-4">
        <h2 className="text-xl font-bold px-2 flex items-center gap-2">
          Registered Users <span className="text-xs bg-primary/20 text-accent px-2 py-0.5 rounded-full">{users.length}</span>
        </h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {users.length === 0 ? (
            <p className="col-span-full text-center py-10 opacity-50 italic">No users yet.</p>
          ) : (
            users.map(u => (
              <Card key={u.id} className="scrapbook-card p-4 flex justify-between items-center group transition-colors hover:bg-secondary/5 border-white/50">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 shrink-0 rounded-full bg-premium-gradient flex items-center justify-center text-white font-bold" aria-hidden="true">
                    {u.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="font-bold text-lg truncate">{u.name}</span>
                    <button
                      type="button"
                      aria-label={revealedPasswords[u.id] ? `Hide passcode for ${u.name}` : `Show passcode for ${u.name}`}
                      className="text-left text-[10px] uppercase tracking-wider text-muted-foreground font-bold cursor-pointer hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded"
                      onClick={() => setRevealedPasswords(prev => ({ ...prev, [u.id]: !prev[u.id] }))}
                    >
                      Pass: {revealedPasswords[u.id] ? u.passcode : '••••••••'}
                    </button>
                  </div>
                </div>
                <div className="flex gap-2 shrink-0">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setUserToManage(u);
                      setManagePass('');
                      setManageError('');
                    }}
                    className="rounded-full font-bold text-xs h-9 hover:bg-primary/20"
                  >
                    Manage
                  </Button>
                  <Button 
                    size="sm" 
                    variant="ghost" 
                    aria-label={`Delete ${u.name}`}
                    onClick={() => setUserToDelete(u)}
                    className="rounded-full w-9 h-9 p-0 text-muted-foreground hover:text-accent"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </Button>
                </div>
              </Card>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

