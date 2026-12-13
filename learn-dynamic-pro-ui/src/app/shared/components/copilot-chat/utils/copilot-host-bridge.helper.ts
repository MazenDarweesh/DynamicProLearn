import { normalizeArabicText } from '../../../../core/services/erp-automation';

export interface HostAttributesSnapshot {
  apiUrl?: string;
  backendUrl?: string;
  erpKey?: string;
  activeScreenKey?: string;
  lmsPageId?: string;
  u?: string;
  p?: string;
  token?: string;
  ssoToken?: string;
  hideHeader?: boolean;
  inline?: boolean;
  useUnifiedChat?: boolean;
}

export function readHostElementAttributes(
  hostEl: HTMLElement | undefined,
  current: HostAttributesSnapshot
): HostAttributesSnapshot {
  if (!hostEl || !hostEl.getAttribute) {
    return current;
  }

  const getAttr = (kebab: string, camel: string) => {
    const val = hostEl.getAttribute(kebab) || hostEl.getAttribute(camel);
    return val ? val.trim() : undefined;
  };

  const clean = (val?: string) => {
    if (!val) return undefined;
    return val.trim().replace(/[<>]/g, '');
  };

  const hideHeaderAttr = getAttr('hide-header', 'hideHeader');
  const inlineAttr = getAttr('inline', 'inline');
  const hasUnifiedAttr = hostEl.hasAttribute('use-unified-chat') || hostEl.hasAttribute('useUnifiedChat');
  const unifiedRaw = hostEl.getAttribute('use-unified-chat') ?? hostEl.getAttribute('useUnifiedChat');
  const resolvedScreenKey = clean(
    current.activeScreenKey ||
      getAttr('active-screen-key', 'activeScreenKey') ||
      getAttr('active-screen', 'activeScreen')
  );

  return {
    apiUrl: clean(current.apiUrl || getAttr('api-url', 'apiUrl')),
    backendUrl: clean(current.backendUrl || getAttr('backend-url', 'backendUrl')),
    erpKey: clean(current.erpKey || resolvedScreenKey || getAttr('erp-key', 'erpKey')),
    activeScreenKey: resolvedScreenKey,
    lmsPageId: clean(current.lmsPageId || getAttr('lms-page-id', 'lmsPageId')),
    u: clean(current.u || getAttr('u', 'u')),
    p: clean(current.p || getAttr('p', 'p')),
    token: clean(current.token || getAttr('token', 'token')),
    ssoToken: clean(current.ssoToken || getAttr('sso-token', 'ssoToken')),
    hideHeader: hideHeaderAttr != null ? hideHeaderAttr === 'true' || hideHeaderAttr === '' : current.hideHeader,
    inline: inlineAttr != null ? inlineAttr === 'true' || inlineAttr === '' : current.inline,
    useUnifiedChat: hasUnifiedAttr
      ? unifiedRaw !== 'false' && unifiedRaw !== '0'
      : current.useUnifiedChat,
  };
}

export function applyEmbeddedHostStyles(
  hostEl: HTMLElement | undefined,
  currentInline: boolean,
  currentHideHeader: boolean
): { isEmbedded: boolean; inline: boolean; hideHeader: boolean } {
  if (!hostEl) {
    return { isEmbedded: false, inline: currentInline, hideHeader: currentHideHeader };
  }

  const tagName = hostEl.tagName?.toLowerCase() || '';
  const parent = hostEl.parentElement;
  const parentTag = parent?.tagName?.toLowerCase() || '';

  const isCustomElement =
    tagName.includes('lms-copilot') || tagName.includes('ai-copilot') || tagName.includes('lms-ai');
  const isInsideContainer = !!(parent && parentTag !== 'body' && parentTag !== 'app-root');
  const hasEmbeddedFlag = !!(window as any)?.__LMS_COPILOT_EMBEDDED__ || !!(window as any)?.__ERP_HOST__;

  if (isCustomElement || isInsideContainer || currentInline || hasEmbeddedFlag) {
    hostEl.style.display = 'flex';
    hostEl.style.flexDirection = 'column';
    hostEl.style.width = '100%';
    hostEl.style.height = '100%';
    hostEl.style.flex = '1';
    hostEl.style.minHeight = '0';

    let current: HTMLElement | null = parent;
    while (current && current.tagName.toLowerCase() !== 'body' && current.tagName.toLowerCase() !== 'app-root') {
      if (current.classList.contains('ai-chat-window')) {
        break;
      }
      current.style.flex = '1';
      current.style.display = 'flex';
      current.style.flexDirection = 'column';
      current.style.minHeight = '0';
      current.style.height = '100%';
      current.style.overflow = 'hidden';
      current = current.parentElement;
    }

    const hasOuterHeader = !!(
      parent?.closest?.('.ai-chat-window') ||
      parent?.querySelector?.('.ai-chat-header') ||
      parent?.parentElement?.querySelector?.('.ai-chat-header')
    );

    return {
      isEmbedded: true,
      inline: true,
      hideHeader: hasOuterHeader ? true : currentHideHeader,
    };
  }

  return { isEmbedded: false, inline: currentInline, hideHeader: currentHideHeader };
}

export function isPureNavigationQuery(query: string): boolean {
  const q = normalizeArabicText(query || '').trim();
  if (!q) return false;
  const hasNav = /(?:افتح|اذهب|انتقل|وديني|روح|هات|هاتلي|شاشه|شاشة|صفحه|صفحة)/i.test(q);
  const hasAction =
    /(?:سجل|اضف|انشئ|اعمل|دخل|عدل|تعديل|غير|امسح|احذف|فاتوره جديده|فاتورة جديدة|احفظ|حفظ)/i.test(q);
  return hasNav && !hasAction;
}

export function evaluateActiveScreenMatch(
  query: string,
  activeScreen: { pageId?: string | number; pageName?: string; screenKey?: string; title?: string } | null,
  isDomActive: boolean
): {
  isAlreadyOnMatchingScreen: boolean;
  isExplicitNavRequest: boolean;
  isSetupOrConfigScreen: boolean;
  isAlreadyOnMatchingDomain: boolean;
} {
  const activeRaw = (activeScreen?.pageName || activeScreen?.screenKey || '').trim();
  const activeName = activeRaw.toLowerCase();
  const activeTitleNorm = normalizeArabicText(activeScreen?.title || '').toLowerCase();
  const activePid = activeScreen?.pageId != null ? String(activeScreen.pageId).trim() : '';
  const queryNorm = normalizeArabicText(query || '').toLowerCase();

  const isInvoiceQuery =
    queryNorm.includes('فاتورة') ||
    queryNorm.includes('فواتير') ||
    queryNorm.includes('سند') ||
    queryNorm.includes('قيد');
  const isInvoiceScreen =
    activePid === '244' ||
    activePid === '289' ||
    activeTitleNorm.includes('فاتورة') ||
    activeTitleNorm.includes('فواتير') ||
    activeTitleNorm.includes('مشتريات') ||
    activeName.includes('invoice') ||
    activeName === 'purchases';

  const isSetupOrConfigScreen =
    activePid === '225' ||
    (!isInvoiceScreen && activeName.includes('type')) ||
    activeName.includes('setting') ||
    activeName.includes('config') ||
    activeName.includes('تعريف') ||
    activeName.includes('أنواع') ||
    activeName.includes('انواع') ||
    activeName.includes('تهيئة') ||
    activeTitleNorm.includes('انواع') ||
    activeTitleNorm.includes('أنواع') ||
    activeTitleNorm.includes('اعدادات');

  const isPurchaseQuery =
    queryNorm.includes('مشتريات') || queryNorm.includes('شراء') || queryNorm.includes('مورد');
  const isCurrentPurchase =
    activePid === '289' ||
    (!!activeName && (activeName.includes('purchas') || activeName.includes('مشتريات'))) ||
    activeTitleNorm.includes('مشتريات');

  const isSalesQuery =
    queryNorm.includes('مبيعات') || queryNorm.includes('بيع') || queryNorm.includes('عميل');
  const isCurrentSales =
    activePid === '244' ||
    (!!activeName && (activeName.includes('sale') || activeName.includes('مبيعات'))) ||
    activeTitleNorm.includes('مبيعات');

  const isExplicitNavRequest =
    /^(?:(?:عايز|ممكن|ابغى|اريد|أريد)\s+)?(افتح|إفتح|انتقل|اذهب|وديني|روح|هات|هاتلي|شاشة|شاشه|صفحة|صفحه)\s+/i.test(
      query.trim()
    ) && isPureNavigationQuery(query);
  const isAlreadyOnMatchingDomain =
    !isSetupOrConfigScreen &&
    ((isPurchaseQuery && isCurrentPurchase) || (isSalesQuery && isCurrentSales));

  const isAlreadyOnMatchingScreen =
    isDomActive &&
    !isSetupOrConfigScreen &&
    (!isInvoiceQuery || isInvoiceScreen) &&
    isAlreadyOnMatchingDomain;

  return {
    isAlreadyOnMatchingScreen,
    isExplicitNavRequest,
    isSetupOrConfigScreen,
    isAlreadyOnMatchingDomain,
  };
}

