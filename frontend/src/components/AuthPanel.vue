<script>
import { ArrowRight, CalendarCheck, CheckCircle2, Eye, GraduationCap, LockKeyhole, Mail, UserRound } from 'lucide-vue-next'
import { api } from '../api'

export default {
  name: 'AuthPanel',
  components: { ArrowRight, CalendarCheck, CheckCircle2, Eye, GraduationCap, LockKeyhole, Mail, UserRound },
  data() {
    return {
      mode: 'login',
      name: '',
      email: '',
      password: '',
      error: '',
      loading: false,
    }
  },
  methods: {
    async submit() {
      this.error = ''
      this.loading = true
      try {
        const path = this.mode === 'register' ? '/auth/register' : '/auth/login'
        const payload = {
          email: this.email,
          password: this.password,
          ...(this.mode === 'register' ? { name: this.name } : {}),
        }
        const result = await api(path, {
          method: 'POST',
          body: JSON.stringify(payload),
        })
        this.$emit('authenticated', result.user)
      } catch (error) {
        this.error = error.message
      } finally {
        this.loading = false
      }
    },
  },
}
</script>

<template>
  <div class="flex justify-center w-full bg-stone-50">
  <main class="flex justify-center  w-full max-w-7xl items-center gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[1.08fr_0.92fr] lg:px-8">
    <section class="mx-auto w-full max-w-md overflow-hidden rounded-[2rem] border border-mauve-200/80 bg-white shadow-2xl shadow-slate-700/40">
      <div class=""></div>
      <div class="p-6 sm:p-9">
      <div class="mb-7 flex flex-col justify-center items-center">
        <span class="mb-5 flex size-12 items-center justify-center rounded-2xl bg-sky-50 text-sky-700">
          <GraduationCap :size="24" />
        </span>
        <p class="text-xs font-bold uppercase tracking-[0.18em] text-sky-700">Iskolai nyílt nap</p>
        <h2 class="mt-2 text-3xl font-black tracking-tight text-slate-800">
          {{ mode === 'login' ? 'Üdvözlünk újra!' : 'Hozd létre a fiókodat' }}
        </h2>
        <p class="mt-2 text-sm text-slate-500">
          {{ mode === 'login' ? 'Lépj be, és nézd meg a lefoglalt óráidat.' : 'A regisztrációval azonnal jelentkezhetsz az órákra.' }}
        </p>
      </div>

      <div v-if="error" role="alert" class="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
        {{ error }}
      </div>

      <form class="space-y-4" @submit.prevent="submit">
        <label v-if="mode === 'register'" class="block text-sm font-medium text-slate-700">
          Teljes név
          <div class="relative mt-1.5">
            <UserRound :size="18" class="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
            <input v-model="name" required maxlength="255" autocomplete="name" class="w-full rounded-xl border border-slate-300 bg-slate-50/50 py-3 pl-11 pr-4 outline-none transition placeholder:text-slate-400 focus:border-blue-600 focus:bg-white" placeholder="Például Kiss Anna">
          </div>
        </label>
        <label class="block text-sm font-semibold text-slate-700">
          E-mail-cím
          <div class="relative mt-1.5">
            <Mail :size="18" class="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
            <input v-model="email" required type="email" maxlength="255" autocomplete="email" class="w-full rounded-xl border border-slate-300 bg-slate-50/50 py-3 pl-11 pr-4 outline-none transition placeholder:text-slate-400 focus:border-sky-600 focus:bg-white" placeholder="nev@email.hu">
          </div>
        </label>
        <label class="block text-sm font-semibold text-slate-700">
          Jelszó
          <div class="relative mt-1.5">
            <LockKeyhole :size="18" class="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
            <input v-model="password" required type="password" :minlength="mode === 'register' ? 8 : undefined" maxlength="128" :autocomplete="mode === 'login' ? 'current-password' : 'new-password'" class="w-full rounded-xl border border-slate-300 bg-slate-50/50 py-3 pl-11 pr-4 outline-none transition placeholder:text-slate-400 focus:border-sky-600 focus:bg-white" :placeholder="mode === 'register' ? 'Legalább 8 karakter' : 'Add meg a jelszavad'">
          </div>
        </label>
        <div class="flex justify-center items-center p-2">
        <button type="submit" :disabled="loading" class="flex px-9 py-3 items-center justify-center gap-2 rounded-3xl bg-blue-500  font-bold text-white shadow-lg shadow-blue-700/20 transition hover:-translate-y-0.5 hover:bg-blue-800 disabled:cursor-wait disabled:opacity-60 disabled:hover:translate-y-0">
          {{ loading ? 'Kis türelmet…' : mode === 'login' ? 'Bejelentkezés' : 'Regisztráció' }}
          <ArrowRight v-if="!loading" :size="18" />
        </button>
        </div>
      </form>

      <p class="mt-6 text-center text-sm text-slate-600">
        {{ mode === 'login' ? 'Még nincs fiókod?' : 'Már van fiókod?' }}
        <button type="button" class="font-semibold text-sky-700 hover:text-sky-900" @click="mode = mode === 'login' ? 'register' : 'login'; error = ''">
          {{ mode === 'login' ? 'Regisztrálok' : 'Bejelentkezem' }}
        </button>
      </p>
      <p class="mt-5 border-t border-slate-100 pt-4 text-center text-xs leading-relaxed text-slate-500">
        A látogatói regisztrációval személyes órarendet készíthetsz. Admin fiókot csak az iskola munkatársai használhatnak.
      </p>
      </div>
    </section>
  </main>
  </div>
</template>
