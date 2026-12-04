<script>
import { Building2, CalendarDays, Clock3, Pencil, Plus, RefreshCw, Trash2, UserRound, UsersRound } from 'lucide-vue-next'
import { api } from '../api'

const resourceTabs = [
  { key: 'lessons', label: 'Órák' },
  { key: 'teachers', label: 'Tanárok' },
  { key: 'subjects', label: 'Tantárgyak' },
  { key: 'rooms', label: 'Termek' },
]

function emptyLesson() {
  return {
    teacherId: '',
    subjectId: '',
    roomId: '',
    startAt: '',
    endAt: '',
    capacity: 20,
  }
}

function toLocalInput(value) {
  const date = new Date(value)
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset())
  return date.toISOString().slice(0, 16)
}

export default {
  name: 'AdminDashboard',
  components: { Building2, CalendarDays, Clock3, Pencil, Plus, RefreshCw, Trash2, UserRound, UsersRound },
  data() {
    return {
      tabs: resourceTabs,
      activeTab: 'lessons',
      lessons: [],
      teachers: [],
      subjects: [],
      rooms: [],
      stats: { lessons: 0, registrations: 0 },
      draft: emptyLesson(),
      editingId: null,
      loading: true,
      saving: false,
      error: '',
      notice: '',
    }
  },
  computed: {
    activeResources() {
      return this[this.activeTab]
    },
    isLessonTab() {
      return this.activeTab === 'lessons'
    },
    canSaveLesson() {
      return this.draft.teacherId && this.draft.subjectId && this.draft.roomId
        && this.draft.startAt && this.draft.endAt && Number(this.draft.capacity) > 0
    },
  },
  mounted() {
    this.loadAll()
  },
  methods: {
    async loadAll() {
      this.loading = true
      this.error = ''
      try {
        const [lessons, teachers, subjects, rooms, stats] = await Promise.all([
          api('/admin/lessons'),
          api('/admin/teachers'),
          api('/admin/subjects'),
          api('/admin/rooms'),
          api('/admin/stats'),
        ])
        this.lessons = lessons
        this.teachers = teachers
        this.subjects = subjects
        this.rooms = rooms
        this.stats = stats
      } catch (error) {
        this.error = error.message
      } finally {
        this.loading = false
      }
    },
    formatDate(value) {
      return new Intl.DateTimeFormat('hu-HU', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(value))
    },
    beginEdit(item) {
      this.error = ''
      this.notice = ''
      this.editingId = item.id
      this.draft = this.isLessonTab
        ? {
            teacherId: String(item.teacherId),
            subjectId: String(item.subjectId),
            roomId: String(item.roomId),
            startAt: toLocalInput(item.startAt),
            endAt: toLocalInput(item.endAt),
            capacity: item.capacity,
          }
        : { name: item.name }
    },
    cancelEdit() {
      this.editingId = null
      this.draft = this.isLessonTab ? emptyLesson() : { name: '' }
    },
    async save() {
      this.error = ''
      this.notice = ''
      this.saving = true
      try {
        const editing = this.editingId !== null
        let payload = this.draft
        if (this.isLessonTab) {
          payload = {
            teacherId: Number(this.draft.teacherId),
            subjectId: Number(this.draft.subjectId),
            roomId: Number(this.draft.roomId),
            startAt: new Date(this.draft.startAt).toISOString(),
            endAt: new Date(this.draft.endAt).toISOString(),
            capacity: Number(this.draft.capacity),
          }
        }
        const endpoint = `/admin/${this.activeTab}${editing ? `/${this.editingId}` : ''}`
        await api(endpoint, {
          method: editing ? 'PUT' : 'POST',
          body: JSON.stringify(payload),
        })
        this.notice = editing ? 'A módosításokat elmentettük.' : 'Az új elem létrejött.'
        this.cancelEdit()
        await this.loadAll()
      } catch (error) {
        this.error = error.message
      } finally {
        this.saving = false
      }
    },
    async remove(item) {
      const label = this.isLessonTab ? 'órát' : 'elemet'
      if (!window.confirm(`Biztosan törlöd ezt az ${label}?`)) return
      this.error = ''
      this.notice = ''
      try {
        await api(`/admin/${this.activeTab}/${item.id}`, { method: 'DELETE' })
        this.notice = this.isLessonTab
          ? 'Az óra és a hozzá tartozó jelentkezések törlődtek.'
          : 'Az elem törlődött.'
        await this.loadAll()
      } catch (error) {
        this.error = error.message
      }
    },
  },
}
</script>

<template>
  <main class="mx-auto w-full max-w-7xl space-y-7 px-4 py-8 sm:px-6 lg:px-8">
    <section class="relative overflow-hidden rounded-[2rem] bg-slate-950 px-6 py-8 text-white shadow-xl shadow-slate-300/30 sm:flex sm:items-end sm:justify-between sm:px-9 sm:py-9">
      <div class="absolute -right-16 -top-20 size-64 rounded-full bg-emerald-500/20 blur-3xl"></div>
      <div>
        <p class="relative text-xs font-bold uppercase tracking-[0.2em] text-emerald-300">Iskolai munkatársak</p>
        <h1 class="relative mt-2 text-3xl font-black tracking-tight sm:text-4xl">Adminisztráció</h1>
        <p class="mt-2 text-sm text-slate-300">Kezeld az órákat, a tanárokat, a tantárgyakat és a termeket.</p>
      </div>
      <div class="relative mt-5 flex gap-3 sm:mt-0">
        <div class="min-w-28 rounded-2xl border border-white/10 bg-white/10 px-4 py-3 backdrop-blur">
          <CalendarDays :size="17" class="mb-2 text-emerald-300" />
          <p class="text-2xl font-bold">{{ stats.lessons }}</p>
          <p class="text-xs text-slate-300">meghirdetett óra</p>
        </div>
        <div class="min-w-28 rounded-2xl border border-white/10 bg-white/10 px-4 py-3 backdrop-blur">
          <UsersRound :size="17" class="mb-2 text-emerald-300" />
          <p class="text-2xl font-bold">{{ stats.registrations }}</p>
          <p class="text-xs text-slate-300">jelentkezés</p>
        </div>
      </div>
    </section>

    <div v-if="error" role="alert" class="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{{ error }}</div>
    <div v-if="notice" role="status" class="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{{ notice }}</div>

    <div class="overflow-x-auto border-b border-slate-200">
      <nav class="flex min-w-max gap-2" aria-label="Adminisztrációs területek">
        <button
          v-for="tab in tabs"
          :key="tab.key"
          type="button"
          class="border-b-2 px-4 py-3 text-sm font-semibold transition"
          :class="activeTab === tab.key ? 'border-emerald-700 text-emerald-800' : 'border-transparent text-slate-500 hover:text-slate-900'"
          @click="activeTab = tab.key; cancelEdit(); error = ''; notice = ''"
        >
          <span class="flex items-center gap-2">
            <CalendarDays v-if="tab.key === 'lessons'" :size="16" />
            <UserRound v-else-if="tab.key === 'teachers'" :size="16" />
            <Building2 v-else-if="tab.key === 'rooms'" :size="16" />
            <span v-else class="flex size-4 items-center justify-center text-[11px] font-black">T</span>
            {{ tab.label }}
          </span>
        </button>
      </nav>
    </div>

    <section class="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div class="min-w-0">
        <div class="mb-4 flex items-center justify-between gap-4">
          <div>
            <h2 class="text-xl font-bold text-slate-950">{{ tabs.find((tab) => tab.key === activeTab)?.label }}</h2>
            <p class="mt-1 text-sm text-slate-500">{{ activeResources.length }} elem</p>
          </div>
          <button type="button" class="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-bold text-slate-600 shadow-sm transition hover:text-emerald-800" @click="loadAll">
            <RefreshCw :size="16" :class="{ 'animate-spin': loading }" /> Frissítés
          </button>
        </div>

        <div v-if="loading" class="rounded-2xl border border-slate-200 bg-white p-8 text-center text-slate-500">Adatok betöltése…</div>
        <div v-else-if="!activeResources.length" class="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
          Még nincs ilyen elem. Hozz létre egyet az űrlapon.
        </div>

        <div v-else class="space-y-3">
          <article v-for="item in activeResources" :key="item.id" class="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm transition hover:border-emerald-200 hover:shadow-md sm:p-5">
            <template v-if="isLessonTab">
              <div class="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p class="flex items-center gap-2 font-bold text-slate-950"><CalendarDays :size="17" class="text-emerald-600" />{{ item.subjectName }} <span class="font-normal text-slate-400">·</span> {{ item.teacherName }}</p>
                  <p class="mt-2 flex items-center gap-2 text-sm text-slate-600"><Clock3 :size="15" />{{ formatDate(item.startAt) }} – {{ formatDate(item.endAt) }}</p>
                  <p class="mt-1 text-sm text-slate-500">{{ item.roomName }} · {{ item.registeredCount }}/{{ item.capacity }} fő</p>
                </div>
              </div>
            </template>
            <div v-else class="flex items-center justify-between gap-3">
              <div>
                <p class="font-semibold text-slate-900">{{ item.name }}</p>
                <p class="mt-1 text-xs text-slate-400">Azonosító: {{ item.id }}</p>
              </div>
            </div>
            <div class="mt-4 flex justify-end gap-2 border-t border-slate-100 pt-3">
              <button type="button" class="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-bold text-emerald-800 hover:bg-emerald-50" @click="beginEdit(item)"><Pencil :size="15" />Szerkesztés</button>
              <button type="button" class="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-bold text-rose-700 hover:bg-rose-50" @click="remove(item)"><Trash2 :size="15" />Törlés</button>
            </div>
          </article>
        </div>
      </div>

      <form class="space-y-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-lg shadow-slate-200/50 lg:sticky lg:top-28" @submit.prevent="save">
        <div>
          <p class="text-xs font-semibold uppercase tracking-widest text-emerald-700">{{ editingId ? 'Szerkesztés' : 'Új elem' }}</p>
          <h3 class="mt-1 text-lg font-bold text-slate-950">{{ editingId ? 'Adatok módosítása' : 'Létrehozás' }}</h3>
        </div>

        <template v-if="isLessonTab">
          <label class="block text-sm font-medium text-slate-700">Tanár
            <select v-model="draft.teacherId" required class="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5">
              <option value="" disabled>Válassz tanárt</option>
              <option v-for="teacher in teachers" :key="teacher.id" :value="String(teacher.id)">{{ teacher.name }}</option>
            </select>
          </label>
          <label class="block text-sm font-medium text-slate-700">Tantárgy
            <select v-model="draft.subjectId" required class="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5">
              <option value="" disabled>Válassz tantárgyat</option>
              <option v-for="subject in subjects" :key="subject.id" :value="String(subject.id)">{{ subject.name }}</option>
            </select>
          </label>
          <label class="block text-sm font-medium text-slate-700">Terem
            <select v-model="draft.roomId" required class="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5">
              <option value="" disabled>Válassz termet</option>
              <option v-for="room in rooms" :key="room.id" :value="String(room.id)">{{ room.name }}</option>
            </select>
          </label>
          <label class="block text-sm font-medium text-slate-700">Kezdés
            <input v-model="draft.startAt" required type="datetime-local" class="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5">
          </label>
          <label class="block text-sm font-medium text-slate-700">Befejezés
            <input v-model="draft.endAt" required type="datetime-local" class="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5">
          </label>
          <label class="block text-sm font-medium text-slate-700">Maximális létszám
            <input v-model.number="draft.capacity" required type="number" min="1" max="10000" class="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5">
          </label>
          <p v-if="!teachers.length || !subjects.length || !rooms.length" class="rounded-lg bg-amber-50 p-3 text-xs leading-relaxed text-amber-800">
            Óra meghirdetése előtt hozz létre legalább egy tanárt, tantárgyat és termet a megfelelő füleken.
          </p>
        </template>

        <label v-else class="block text-sm font-medium text-slate-700">
          Név
          <input v-model.trim="draft.name" required maxlength="255" class="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5" :placeholder="activeTab === 'teachers' ? 'Például Nagy Júlia' : activeTab === 'subjects' ? 'Például Biológia' : 'Például A1 terem'">
        </label>

        <div class="flex gap-2">
          <button type="submit" :disabled="saving || (isLessonTab && !canSaveLesson)" class="flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 text-sm font-bold text-white shadow-md shadow-emerald-700/15 transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50">
            <Plus v-if="!editingId" :size="17" /><Pencil v-else :size="17" />
            {{ saving ? 'Mentés…' : editingId ? 'Módosítások mentése' : 'Létrehozás' }}
          </button>
          <button v-if="editingId" type="button" class="rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50" @click="cancelEdit">Mégse</button>
        </div>
      </form>
    </section>
  </main>
</template>
