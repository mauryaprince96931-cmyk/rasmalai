
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { UserPlus, Trash2, Key, User as UserIcon, AlertCircle, CheckCircle2, Heart } from 'lucide-react';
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

const field = 'stitched-input !rounded-full h-14 px-5 text-center text-base font-semibold';

export const LoginScreen = ({ onUserLogin }: { onUserLogin: (user: User) => void }) => {
  const [admin, setAdmin] = useState(false);
  const [id, setId] = useState('');
  const [pass, setPass] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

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
      } else {
        const user = await findUserByNameAndPass(id.trim(), pass);
        if (user) onUserLogin(user);
        else setError('Hmm, that code doesn’t open this note. Try again 🥺');
      }
    } catch (err: any) {
      setError(errorText(err?.code));
    } finally {
      setBusy(false);
    }
  };

  const switchMode = () => {
    setAdmin(!admin);
    setId('');
    setPass('');
    setError('');
  };

  return (
    <main className="relative z-10 w-full max-w-sm px-5 pt-10 pb-8">
      {/* Same heart tile as the loading screen, pinned like a seal */}
      <motion.div
        aria-hidden="true"
        animate={{ y: [0, -5, 0] }}
        transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
        className="relative z-10 mx-auto -mb-10 flex h-20 w-20 items-center justify-center rounded-2xl border-2 border-dashed border-white/60 bg-primary shadow-soft"
      >
        <Heart className="h-10 w-10 fill-white text-white" />
      </motion.div>

      <div className="scrapbook-card !px-6 !pt-16 !pb-6 text-center">
        <h1 className="text-gradient text-3xl font-heading font-extrabold">
          {admin ? 'Keeper’s key' : 'A little note for you'}
        </h1>
        <p className="mx-auto mt-2 font-semibold text-muted-foreground">
          {admin ? 'Sign in to create and edit notes.' : 'Tell me it’s really you, cutie 💌'}
        </p>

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
            className={field}
          />

          {error && (
            <p role="alert" className="mx-auto text-sm font-bold text-accent">{error}</p>
          )}

          <Button
            type="submit"
            disabled={busy}
            className="pill-button bg-premium-gradient !rounded-full h-14 w-full text-lg font-bold"
          >
            {busy ? 'Opening… ✨' : admin ? 'Sign in 🎀' : 'Open my note 💖'}
          </Button>
        </form>

        <button
          type="button"
          onClick={switchMode}
          className="mt-4 min-h-11 rounded-full px-4 text-sm font-bold text-muted-foreground focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
        >
          {admin ? 'Back to my note' : 'Admin login'}
        </button>
      </div>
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

