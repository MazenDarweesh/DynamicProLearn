import { TestBed } from '@angular/core/testing';
import { MarkdownService, provideMarkdown } from 'ngx-markdown';
import { renderCopilotMessageText, RenderableChatMessage } from './copilot-citation.utils';

describe('copilot-citation.utils', () => {
  const sampleSources = [
    {
      type: 'video' as const,
      url: 'https://youtu.be/YOcWjexLhyM?t=240s',
      title: 'المصدر [1] — مقطع فيديو (04:00 - 06:00)',
      start: 240,
      end: 360,
    },
    {
      type: 'video' as const,
      url: 'https://youtu.be/YOcWjexLhyM?t=120s',
      title: 'المصدر [2] — مقطع فيديو (02:00 - 04:00)',
      start: 120,
      end: 240,
    },
  ];

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideMarkdown()],
    });
  });

  it('converts standard [1, 2] citations into valid anchor tags via ngx-markdown', async () => {
    const markdownService = TestBed.inject(MarkdownService);
    const msg: RenderableChatMessage = {
      text: 'الشرح متاح في الفيديو [1, 2].',
      sources: sampleSources,
    };

    const md = renderCopilotMessageText(msg);
    expect(md).toContain('[\\[1\\]](https://youtu.be/YOcWjexLhyM?t=240s "مقطع فيديو (04:00 - 06:00)")');
    expect(md).toContain('[\\[2\\]](https://youtu.be/YOcWjexLhyM?t=120s "مقطع فيديو (02:00 - 04:00)")');

    const html = await markdownService.parse(md);
    expect(html).toContain('<a href="https://youtu.be/YOcWjexLhyM?t=240s"');
    expect(html).toContain('<a href="https://youtu.be/YOcWjexLhyM?t=120s"');
    expect(html).not.toContain('](');
  });

  it('strips surrounding backticks around citations so links are clickable instead of <code>', async () => {
    const markdownService = TestBed.inject(MarkdownService);
    const msg: RenderableChatMessage = {
      text: 'راجع الخطوات `[1, 2]` بالتفصيل.',
      sources: sampleSources,
    };

    const md = renderCopilotMessageText(msg);
    expect(md).not.toContain('`');
    const html = await markdownService.parse(md);
    expect(html).toContain('<a href="https://youtu.be/YOcWjexLhyM?t=240s"');
    expect(html).not.toContain('<code>');
  });

  it('normalizes double-bracketed [[1]] citations without producing triple brackets', async () => {
    const markdownService = TestBed.inject(MarkdownService);
    const msg: RenderableChatMessage = {
      text: 'تفاصيل إضافية [[1]].',
      sources: sampleSources,
    };

    const md = renderCopilotMessageText(msg);
    expect(md).not.toContain('[[[');
    const html = await markdownService.parse(md);
    expect(html).toContain('<a href="https://youtu.be/YOcWjexLhyM?t=240s"');
  });

  it('does not re-wrap already formatted markdown citation links', () => {
    const msg: RenderableChatMessage = {
      text: 'انظر [[1]](https://youtu.be/YOcWjexLhyM?t=240s "مقطع فيديو") للمراجعة.',
      sources: sampleSources,
    };

    const md = renderCopilotMessageText(msg);
    expect(md).toBe(msg.text);
  });
});
