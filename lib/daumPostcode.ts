const KAKAO_POSTCODE_SCRIPT_URL = '//t1.kakaocdn.net/mapjsapi/bundle/postcode/prod/postcode.v2.js';

function getPostcodeConstructor(): any {
  if (typeof window === 'undefined') return null;
  return (window as any).kakao?.Postcode || (window as any).daum?.Postcode || null;
}

export function openDaumPostcode(onSelect: (zipcode: string, address: string) => void) {
  const run = () => {
    const Postcode = getPostcodeConstructor();
    if (!Postcode) return;
    new Postcode({
      oncomplete: function(data: any) {
        let addr = data.userSelectedType === 'R' ? data.roadAddress : data.jibunAddress;
        let extraAddr = '';
        if (data.userSelectedType === 'R') {
          if (data.bname !== '' && /[동|로|가]$/g.test(data.bname)) extraAddr += data.bname;
          if (data.buildingName !== '' && data.apartment === 'Y') {
            extraAddr += (extraAddr !== '' ? ', ' + data.buildingName : data.buildingName);
          }
          if (extraAddr !== '') addr += ` (${extraAddr})`;
        }
        onSelect(data.zonecode, addr);
      }
    }).open();
  };

  if (getPostcodeConstructor()) {
    run();
  } else {
    if (!document.querySelector('script[src*="postcode.v2.js"]')) {
      const script = document.createElement('script');
      script.src = KAKAO_POSTCODE_SCRIPT_URL;
      document.head.appendChild(script);
    }
    const interval = setInterval(() => {
      if (getPostcodeConstructor()) {
        clearInterval(interval);
        run();
      }
    }, 50);
  }
}
