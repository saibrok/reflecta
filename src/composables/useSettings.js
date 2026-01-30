import { onMounted, reactive, watch } from 'vue';

const SETTINGS_KEY = 'reflecta:settings';

export const useSettings = () => {
  const settings = reactive({
    sections: 6,
    sectionRotation: 0,
    showSections: true,
    mirrorForTwo: false,
    mirrorAxis: 'leftRight',
    mirrorForFour: false,
    guideRotation: 0,
    showGuides: true,
    brushSize: 6,
    opacity: 0.85,
    smoothingEnabled: false,
    primaryColor: '#ff7a59',
    secondaryColor: '#48e0c5',
    backgroundColor: '#0f1115',
    backgroundOpacity: 1,
    exportBackground: false,
    eraser: false,
    guide: 'none',
  });

  const loadSettings = () => {
    const stored = localStorage.getItem(SETTINGS_KEY);
    if (!stored) return;
    try {
      const parsed = JSON.parse(stored);
      Object.assign(settings, parsed);
    } catch (error) {
      console.warn('Reflecta settings load failed', error);
    }
  };

  const saveSettings = () => {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  };

  onMounted(() => {
    loadSettings();
  });

  watch(
    settings,
    () => {
      saveSettings();
    },
    { deep: true },
  );

  return {
    settings,
  };
};
