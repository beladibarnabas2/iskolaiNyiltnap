<script>
import { CalendarDays, GraduationCap, LayoutDashboard, LogOut, RefreshCw } from 'lucide-vue-next'
import { api } from './api'
import AdminDashboard from './components/AdminDashboard.vue'
import AuthPanel from './components/AuthPanel.vue'
import VisitorDashboard from './components/VisitorDashboard.vue'

export default {
  name: 'App',
  components: { AdminDashboard, AuthPanel, VisitorDashboard, CalendarDays, GraduationCap, LayoutDashboard, LogOut, RefreshCw },
  data() {
    return {
      user: null,
      page: 'schedule',
      loading: true,
      connectionError: '',
    }
  },
  computed: {
    isAdmin() {
      return this.user?.role === 'admin'
    },
  },
  async mounted() {
    try {
      const result = await api('/auth/me')
      this.user = result.user
      this.page = this.isAdmin ? 'admin' : 'schedule'
    } catch (error) {
      if (error.status !== 401) {
        this.connectionError = error.message
      }
    } finally {
      this.loading = false
    }
  },
  methods: {
    onAuthenticated(user) {
      this.user = user
      this.page = user.role === 'admin' ? 'admin' : 'schedule'
      this.connectionError = ''
    },
    async logout() {
      try {
        await api('/auth/logout', { method: 'POST' })
        this.user = null
        this.page = 'schedule'
      } catch (error) {
        if (error.status === 401) {
          this.user = null
        } else {
          this.connectionError = error.message
        }
      }
    },
  },
}
</script>

<template>
  <div class="min-h-dvh bg-[#f4f7f5] text-slate-900">
    <header class="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur">
      <div class="mx-auto flex min-h-20 w-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <button type="button" class="group flex items-center gap-3 text-left" @click="page = isAdmin ? 'admin' : 'schedule'">
          <span class="flex size-11 items-center justify-center rounded-2xl bg-emerald-700 text-white shadow-lg shadow-emerald-700/20 transition group-hover:-translate-y-0.5">
            <GraduationCap :size="23" stroke-width="2" />
          </span>
          <span>
            <span class="block text-base font-extrabold tracking-tight text-slate-950">Nyílt nap</span>
            <span class="block text-xs font-medium text-slate-500">Óralátogatás és regisztráció</span>
          </span>
        </button>

        <nav v-if="user" class="flex items-center gap-1 sm:gap-2">
          <button
            type="button"
            class="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-bold transition"
            :class="page === (isAdmin ? 'admin' : 'schedule') ? 'bg-emerald-50 text-emerald-800' : 'text-slate-600 hover:bg-slate-100'"
            @click="page = isAdmin ? 'admin' : 'schedule'"
          >
            <LayoutDashboard v-if="isAdmin" :size="17" />
            <CalendarDays v-else :size="17" />
            <span class="hidden sm:inline">{{ isAdmin ? 'Admin felület' : 'Órarend' }}</span>
          </button>
          <div class="mx-1 hidden h-8 w-px bg-slate-200 sm:block"></div>
          <span class="hidden max-w-40 truncate text-sm font-semibold text-slate-600 md:block">{{ user.name }}</span>
          <button type="button" class="flex size-10 items-center justify-center rounded-xl text-slate-500 transition hover:bg-rose-50 hover:text-rose-700" title="Kilépés" @click="logout">
            <LogOut :size="19" />
          </button>
        </nav>
      </div>
    </header>

    <div v-if="connectionError" role="alert" class="mx-auto mt-5 max-w-7xl px-4 sm:px-6 lg:px-8">
      <div class="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
        Nem sikerült kapcsolódni a backendhez: {{ connectionError }}
      </div>
    </div>

    <div v-if="loading" class="mx-auto flex min-h-[60vh] max-w-7xl items-center justify-center px-4 text-sm font-medium text-slate-500">
      <RefreshCw :size="18" class="mr-2 animate-spin" />
      Az alkalmazás betöltése…
    </div>
    <AuthPanel v-else-if="!user" @authenticated="onAuthenticated" />
    <AdminDashboard v-else-if="isAdmin" />
    <VisitorDashboard v-else />

    <footer class="border-t border-slate-200 bg-white px-4 py-5 text-center text-xs text-slate-500">
      Nyílt nap regisztrációs rendszer · Iskolai órák, férőhelyfoglalás és saját menetrend
    </footer>
  </div>
</template>
