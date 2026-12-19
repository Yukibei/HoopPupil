import { defineStore } from 'pinia'
import { useDark } from '@vueuse/core'
import defaultSettings from '@/settings'
import { useDynamicTitle } from '@/utils/dynamicTitle'

const storageSetting = JSON.parse(localStorage.getItem('layout-setting') || '{}')
const initialThemeMode = storageSetting.sideTheme === 'theme-dark' ? 'dark' : 'light'

const isDark = useDark({
  initialValue: initialThemeMode,
  selector: 'html',
  attribute: 'class',
  valueDark: 'dark',
  valueLight: 'light'
})

const {
  showSettings,
  navType,
  tagsView,
  tagsIcon,
  fixedHeader,
  sidebarLogo,
  dynamicTitle,
  footerVisible,
  footerContent
} = defaultSettings

const useSettingsStore = defineStore('settings', {
  state: () => ({
    title: '',
    theme: storageSetting.theme || '#ff4d4d',
    sideTheme: storageSetting.sideTheme || 'theme-light',
    showSettings,
    navType: storageSetting.navType === undefined ? navType : storageSetting.navType,
    tagsView: storageSetting.tagsView === undefined ? tagsView : storageSetting.tagsView,
    tagsIcon: storageSetting.tagsIcon === undefined ? tagsIcon : storageSetting.tagsIcon,
    fixedHeader: storageSetting.fixedHeader === undefined ? fixedHeader : storageSetting.fixedHeader,
    sidebarLogo: storageSetting.sidebarLogo === undefined ? sidebarLogo : storageSetting.sidebarLogo,
    dynamicTitle: storageSetting.dynamicTitle === undefined ? dynamicTitle : storageSetting.dynamicTitle,
    footerVisible: storageSetting.footerVisible === undefined ? footerVisible : storageSetting.footerVisible,
    footerContent,
    isDark: storageSetting.sideTheme === 'theme-dark' || isDark.value
  }),
  actions: {
    changeSetting(data) {
      const { key, value } = data
      if (Object.prototype.hasOwnProperty.call(this, key)) {
        this[key] = value
      }
    },
    setTitle(title) {
      this.title = title
      useDynamicTitle()
    },
    setDarkMode(value) {
      const nextValue = Boolean(value)
      this.isDark = nextValue
      isDark.value = nextValue
    },
    toggleTheme() {
      this.setDarkMode(!this.isDark)
    }
  }
})

export default useSettingsStore
