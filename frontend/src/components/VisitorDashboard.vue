<script>
import { CalendarDays, Clock3, MapPin, RefreshCw, TicketCheck, Trash2, UserRound } from 'lucide-vue-next'
import { api } from '../api'

export default {
  name: 'VisitorDashboard',
  components: { CalendarDays, Clock3, MapPin, RefreshCw, TicketCheck, Trash2, UserRound },
  data() {
    return {
      lessons: [],
      loading: true,
      busyLessonId: null,
      error: '',
      notice: '',
    }
  },
  computed: {
    myLessons() {
      return this.lessons.filter((lesson) => lesson.isRegistered)
    },
    availableLessons() {
      return this.lessons.filter((lesson) => !lesson.isRegistered)
    },
  },
  mounted() {
    this.loadLessons()
  },
  methods: {
    async loadLessons() {
      this.loading = true
      this.error = ''
      try {
        this.lessons = await api('/lessons')
      } catch (error) {
        this.error = error.message
      } finally {
        this.loading = false
      }
    },
    formatDate(value) {
      return new Intl.DateTimeFormat('hu-HU', {
        weekday: 'short',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(value))
    },
    formatConflict(lesson) {
      if (!lesson.conflictSubject || !lesson.conflictStartAt || !lesson.conflictEndAt) {
        return ''
      }
      return `Ekkor már a(z) „${lesson.conflictSubject}” órára jelentkeztél (${this.formatDate(lesson.conflictStartAt)}–${this.formatDate(lesson.conflictEndAt)}).`
    },
    async register(lesson) {
      this.busyLessonId = lesson.id
      this.error = ''
      this.notice = ''
      try {
        const result = await api(`/lessons/${lesson.id}/register`, { method: 'POST' })
        this.notice = result.message
        await this.loadLessons()
      } catch (error) {
        this.error = error.message
      } finally {
        this.busyLessonId = null
      }
    },
    async cancel(lesson) {
      this.busyLessonId = lesson.id
      this.error = ''
      this.notice = ''
      try {
        await api(`/lessons/${lesson.id}/register`, { method: 'DELETE' })
        this.notice = 'A jelentkezést visszamondtad, a hely felszabadult.'
        await this.loadLessons()
      } catch (error) {
        this.error = error.message
      } finally {
        this.busyLessonId = null
      }
    },
  },
}
</script>

<template>
  <main class="mx-auto w-full max-w-7xl space-y-9 px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
    <section class="relative overflow-hidden rounded-[2rem] bg-slate-950 px-6 py-8 text-white shadow-xl shadow-slate-300/30 sm:px-9 sm:py-10">
      <div class="absolute -right-20 -top-24 size-72 rounded-full bg-emerald-500/20 blur-3xl"></div>
      <div class="absolute bottom-0 right-1/3 size-40 rounded-full bg-teal-400/10 blur-2xl"></div>
      <p class="relative text-xs font-bold uppercase tracking-[0.2em] text-emerald-300">A te nyílt napod</p>
      <div class="relative mt-3 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 class="text-3xl font-black tracking-tight sm:text-4xl">Állítsd össze a programodat</h1>
          <p class="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
            Válassz az órák közül, és nézd meg, melyik teremben, mikor és kivel lesznek.
          </p>
        </div>
        <div class="flex gap-3 text-center">
          <div class="min-w-24 rounded-2xl border border-white/10 bg-white/10 px-4 py-3 backdrop-blur">
            <p class="text-2xl font-bold">{{ myLessons.length }}</p>
            <p class="text-xs text-slate-300">lefoglalt óra</p>
          </div>
          <div class="min-w-24 rounded-2xl border border-white/10 bg-white/10 px-4 py-3 backdrop-blur">
            <p class="text-2xl font-bold">{{ lessons.length }}</p>
            <p class="text-xs text-slate-300">meghirdetve</p>
          </div>
        </div>
      </div>
    </section>

    <div v-if="error" role="alert" class="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{{ error }}</div>
    <div v-if="notice" role="status" class="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{{ notice }}</div>

    <section>
      <div class="mb-4 flex items-end justify-between gap-4">
        <div>
          <p class="text-xs font-semibold uppercase tracking-widest text-emerald-700">Saját menetrend</p>
          <h2 class="mt-1 text-2xl font-bold text-slate-950">Lefoglalt óráid</h2>
        </div>
        <button type="button" class="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-bold text-slate-600 shadow-sm transition hover:border-emerald-200 hover:text-emerald-800" @click="loadLessons">
          <RefreshCw :size="16" :class="{ 'animate-spin': loading }" /> Frissítés
        </button>
      </div>
      <div v-if="loading" class="rounded-2xl border border-slate-200 bg-white p-8 text-center text-slate-500">Órák betöltése…</div>
      <div v-else-if="!myLessons.length" class="rounded-2xl border border-dashed border-slate-300 bg-white p-7 text-sm text-slate-500">
        Még nincs lefoglalt órád. Válassz egyet a meghirdetett órák közül!
      </div>
      <div v-else class="grid gap-3 sm:grid-cols-2">
        <article v-for="lesson in myLessons" :key="lesson.id" class="flex flex-col justify-between gap-4 rounded-2xl border border-emerald-200 bg-gradient-to-br from-white to-emerald-50/70 p-5 shadow-sm sm:flex-row sm:items-center">
          <div>
            <p class="flex items-center gap-2 font-bold text-slate-950"><TicketCheck :size="18" class="text-emerald-600" />{{ lesson.subjectName }}</p>
            <p class="mt-2 flex items-center gap-2 text-sm text-slate-600"><Clock3 :size="15" />{{ formatDate(lesson.startAt) }}</p>
            <p class="mt-1 flex items-center gap-2 text-sm text-slate-600"><UserRound :size="15" />{{ lesson.teacherName }} <span class="text-slate-300">·</span> <MapPin :size="15" />{{ lesson.roomName }} terem</p>
          </div>
          <button type="button" :disabled="busyLessonId === lesson.id" class="flex shrink-0 items-center justify-center gap-2 rounded-xl border border-rose-200 bg-white px-4 py-2.5 text-sm font-bold text-rose-700 transition hover:bg-rose-50 disabled:opacity-50" @click="cancel(lesson)">
            <Trash2 :size="16" /> {{ busyLessonId === lesson.id ? 'Mentés…' : 'Visszamondás' }}
          </button>
        </article>
      </div>
    </section>

    <section>
      <div class="mb-4">
        <p class="text-xs font-semibold uppercase tracking-widest text-emerald-700">Felfedezés</p>
        <h2 class="mt-1 text-2xl font-bold text-slate-950">Meghirdetett órák</h2>
      </div>
      <div v-if="!loading && !lessons.length" class="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
        <p class="font-semibold text-slate-800">Még nincsenek meghirdetett órák.</p>
        <p class="mt-1 text-sm text-slate-500">Nézz vissza később, amikor az iskola közzétette a programot.</p>
      </div>
      <div v-else class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <article v-for="lesson in availableLessons" :key="lesson.id" class="group flex flex-col rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:border-emerald-200 hover:shadow-xl hover:shadow-slate-200/60">
          <div class="flex items-start justify-between gap-3">
            <div>
              <span class="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700"><CalendarDays :size="14" />Nyílt tanóra</span>
              <h3 class="mt-2 text-lg font-bold text-slate-950">{{ lesson.subjectName }}</h3>
            </div>
            <span class="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">#{{ lesson.id }}</span>
          </div>
          <div class="mt-4 flex-1 space-y-2 text-sm text-slate-600">
            <p class="flex items-start gap-2"><Clock3 :size="16" class="mt-0.5 shrink-0 text-slate-400" /><span>{{ formatDate(lesson.startAt) }}</span></p>
            <p class="flex items-center gap-2"><UserRound :size="16" class="shrink-0 text-slate-400" />{{ lesson.teacherName }}</p>
            <p class="flex items-center gap-2"><MapPin :size="16" class="shrink-0 text-slate-400" />{{ lesson.roomName }} terem</p>
            <p v-if="lesson.conflictSubject" class="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs leading-relaxed text-rose-700">
              {{ formatConflict(lesson) }}
            </p>
          </div>
          <div class="mt-5 flex items-center justify-between gap-2 border-t border-slate-100 pt-4">
            <p class="max-w-[11rem] text-xs font-medium" :class="lesson.conflictSubject || lesson.registeredCount >= lesson.capacity ? 'text-rose-600' : 'text-slate-500'" :title="formatConflict(lesson)">
              {{ lesson.conflictSubject ? 'Időpontütközés' : lesson.registeredCount >= lesson.capacity ? 'Betelt' : `${lesson.capacity - lesson.registeredCount} szabad hely` }}
            </p>
            <button type="button" :disabled="lesson.conflictSubject || lesson.registeredCount >= lesson.capacity || busyLessonId === lesson.id" class="rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-slate-300" :title="formatConflict(lesson)" @click="register(lesson)">
              {{ busyLessonId === lesson.id ? 'Mentés…' : lesson.conflictSubject ? 'Ütközik' : lesson.registeredCount >= lesson.capacity ? 'Betelt' : 'Jelentkezem' }}
            </button>
          </div>
        </article>
      </div>
    </section>
  </main>
</template>
