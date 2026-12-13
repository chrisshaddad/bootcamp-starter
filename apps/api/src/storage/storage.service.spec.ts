import { attachmentDisposition } from './storage.service';

describe('attachmentDisposition', () => {
  it('keeps plain ASCII names as they are', () => {
    expect(attachmentDisposition('report.pdf')).toBe(
      `attachment; filename="report.pdf"; filename*=UTF-8''report.pdf`,
    );
  });

  it('encodes UTF-8 names and gives an ASCII fallback', () => {
    expect(attachmentDisposition('café menu.pdf')).toBe(
      `attachment; filename="caf_ menu.pdf"; filename*=UTF-8''caf%C3%A9%20menu.pdf`,
    );
  });

  it('cannot be broken out of by quotes or backslashes', () => {
    expect(attachmentDisposition(`a"b\\c'(1).txt`)).toBe(
      `attachment; filename="a_b_c'(1).txt"; filename*=UTF-8''a%22b%5Cc%27%281%29.txt`,
    );
  });
});
