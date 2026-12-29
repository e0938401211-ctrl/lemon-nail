// 介面文字。左為繁體中文，右為越南文；新增語言時加一欄即可。
const D = {
  tabBook: ['預約', 'Đặt lịch'], tabMine: ['我的預約', 'Lịch của tôi'], tabAdmin: ['店家後台', 'Quản lý tiệm'],
  bookNow: ['選時間預約', 'Chọn giờ hẹn'], pickStyle: ['挑一款喜歡的', 'Chọn mẫu bạn thích'], pickStyleSub: ['點選款式會自動帶入對應的服務，也可以之後再決定。', 'Chọn mẫu sẽ tự chọn dịch vụ phù hợp, hoặc quyết định sau cũng được.'],
  service: ['服務', 'Dịch vụ'], pickService: ['選擇服務', 'Chọn dịch vụ'], tech: ['美甲師', 'Thợ nail'], pickTech: ['選擇美甲師', 'Chọn thợ nail'], anyTech: ['不指定', 'Ai cũng được'],
  pickTime: ['選擇日期與時間', 'Chọn ngày giờ'], noSlots: ['這天沒有可預約的時段，換一天或改選「不指定」看看。', 'Ngày này đã hết chỗ. Hãy đổi ngày hoặc chọn “Ai cũng được”.'],
  yourInfo: ['你的資料', 'Thông tin của bạn'], name: ['姓名', 'Họ tên'], phone: ['手機', 'Số điện thoại'], note: ['備註（選填）', 'Ghi chú (không bắt buộc)'], notePh: ['例如：需要先卸甲、對某些材料過敏', 'Ví dụ: cần tháo gel cũ, dị ứng vật liệu'],
  summary: ['預約內容', 'Lịch hẹn của bạn'], time: ['時間', 'Thời gian'], style: ['款式', 'Mẫu'], undecided: ['到店再決定', 'Chọn tại tiệm'], notPicked: ['尚未選擇', 'Chưa chọn'], price: ['服務價格', 'Giá dịch vụ'], deposit: ['現在付訂金', 'Đặt cọc bây giờ'], rest: ['到店付餘額', 'Còn lại trả tại tiệm'],
  submitDep: ['送出並付訂金', 'Đặt lịch và trả cọc'], submit: ['送出預約', 'Đặt lịch'], mins: ['分鐘', 'phút'],
  rule: ['預約前 {h} 小時以上取消，訂金全額退還；之後取消或未到，訂金保留到下次折抵。', 'Hủy trước {h} giờ được hoàn cọc toàn bộ; hủy sau đó hoặc không đến, tiền cọc được giữ để trừ vào lần sau.'],
  payTitle: ['支付訂金', 'Thanh toán tiền cọc'], payHold: ['時段先幫你保留 15 分鐘。', 'Tiệm giữ chỗ cho bạn trong 15 phút.'], payDemo: ['示範付款，不會真的扣款。', 'Thanh toán thử, không trừ tiền thật.'], payBtn: ['付款', 'Thanh toán'], later: ['稍後再付', 'Để sau'],
  doneTitle: ['預約完成', 'Đặt lịch thành công'], code: ['預約代碼', 'Mã đặt lịch'], doneTip: ['查詢或取消時會用到代碼和手機號碼。', 'Dùng mã này và số điện thoại để xem hoặc hủy lịch.'], lineTip: ['加入店家 LINE 並傳送這組代碼，就會收到前一天的提醒。', 'Kết bạn LINE với tiệm và gửi mã này để nhận nhắc lịch trước một ngày.'], again: ['再預約一筆', 'Đặt thêm lịch'], see: ['查看預約', 'Xem lịch hẹn'],
  find: ['查詢', 'Tìm'], findTitle: ['查詢我的預約', 'Tìm lịch hẹn của tôi'], cancel: ['取消預約', 'Hủy lịch'], move: ['改時間', 'Đổi giờ'], keep: ['返回', 'Quay lại'], cancelAsk: ['確定要取消這筆預約嗎？', 'Bạn chắc chắn muốn hủy lịch này?'],
  cancelRefund: ['現在取消，訂金會全額退還。', 'Hủy bây giờ sẽ được hoàn lại toàn bộ tiền cọc.'], cancelCredit: ['已超過免費取消時間，訂金會保留到下次折抵。', 'Đã quá hạn hủy miễn phí, tiền cọc sẽ được giữ để trừ vào lần sau.'], moveTitle: ['選擇新的時間', 'Chọn giờ mới'],
  s_pending: ['等待訂金', 'Chờ đặt cọc'], s_confirmed: ['已確認', 'Đã xác nhận'], s_arrived: ['服務中', 'Đang làm'], s_done: ['已完成', 'Hoàn thành'], s_cancelled: ['已取消', 'Đã hủy'], s_no_show: ['未到', 'Không đến'], s_expired: ['逾時釋出', 'Hết hạn giữ chỗ'],
  a_confirmed: ['免訂金確認', 'Xác nhận không cần cọc'], a_arrived: ['客人到店', 'Khách đã đến'], a_done: ['完成服務', 'Hoàn thành'], a_no_show: ['標記未到', 'Khách không đến'], a_cancelled: ['由店家取消', 'Tiệm hủy lịch'],
  d_none: ['無訂金', 'Không cọc'], d_unpaid: ['訂金未付', 'Chưa cọc'], d_paid: ['訂金已付', 'Đã cọc'], d_refund_due: ['待退訂金', 'Cần hoàn cọc'], d_refunded: ['訂金已退', 'Đã hoàn cọc'], d_credit: ['保留折抵', 'Giữ trừ lần sau'], d_used: ['已折抵', 'Đã trừ'],
  mSchedule: ['預約表', 'Lịch hẹn'], mStaff: ['美甲師與班表', 'Thợ và ca làm'], mServices: ['服務與價格', 'Dịch vụ và giá'], mStyles: ['作品集', 'Bộ sưu tập'], mShop: ['店家設定', 'Cài đặt tiệm'],
  today: ['今天', 'Hôm nay'], booked: ['筆預約', 'lịch hẹn'], expected: ['預估營收', 'Doanh thu dự kiến'], addWalk: ['新增預約', 'Thêm lịch'], todo: ['訂金待處理', 'Tiền cọc cần xử lý'], markRefunded: ['已完成退款', 'Đã hoàn tiền'], toRefund: ['改為退款', 'Đổi sang hoàn tiền'], markUsed: ['本次折抵', 'Trừ vào lần này'], dayoff: ['休假', 'Nghỉ'],
  nextStep: ['下一步', 'Bước tiếp theo'], save: ['儲存', 'Lưu'], saved: ['已儲存', 'Đã lưu'], close: ['關閉', 'Đóng'], add: ['新增', 'Thêm'], active: ['開放預約', 'Nhận đặt lịch'],
  nameZh: ['中文名稱', 'Tên tiếng Trung'], nameVi: ['越南文名稱', 'Tên tiếng Việt'], svcNote: ['備註（客人看得到）', 'Ghi chú (khách sẽ thấy)'], minutes: ['需要時間（可不填）', 'Thời gian làm (không bắt buộc)'], hr: ['{n} 小時', '{n} giờ'], noDur: ['不填（先保留 {x}）', 'Không ghi (giữ chỗ {x})'], priceNt: ['價格（可打字）', 'Giá (có thể ghi chữ)'], pricePh: ['例如：800 或 800起', 'Ví dụ: 800 hoặc từ 800'], restVar: ['實際價格扣除訂金', 'Giá thực tế trừ tiền cọc'], skills: ['可做的服務', 'Dịch vụ làm được'], shift: ['每週班表', 'Ca làm hằng tuần'], offDays: ['請假日期', 'Ngày nghỉ phép'], offPh: ['新增請假日', 'Thêm ngày nghỉ'],
  from: ['開始', 'bắt đầu'], to: ['結束', 'kết thúc'],
  photo: ['照片', 'Ảnh'], shopName: ['店名', 'Tên tiệm'], tagline: ['介紹（中文）', 'Giới thiệu (tiếng Trung)'], taglineVi: ['介紹（越南文）', 'Giới thiệu (tiếng Việt)'], color: ['店面顏色', 'Màu của tiệm'], depAmt: ['每筆訂金（元，0 為不收）', 'Tiền cọc mỗi lịch (Đài tệ, 0 là không thu)'], freeH: ['幾小時前可免費取消', 'Hủy miễn phí trước mấy giờ'], leadM: ['最晚幾分鐘前預約', 'Đặt trước ít nhất mấy phút'], address: ['地址', 'Địa chỉ'], addressIn: ['地址與到店說明（預約成功的客人才看得到）', 'Địa chỉ và hướng dẫn (chỉ khách đã đặt lịch thấy)'],
  legal: ['依美容定型化契約規定，店家不得約定沒收客人已付的費用，因此系統不提供「沒收訂金」選項。', 'Theo quy định hợp đồng mẫu ngành làm đẹp tại Đài Loan, tiệm không được thỏa thuận tịch thu tiền khách đã trả, nên hệ thống không có tùy chọn “mất cọc”.'],
  install: ['加到手機主畫面', 'Thêm vào màn hình chính'], installSub: ['之後點桌面圖示就能打開，不必下載 App。', 'Lần sau chỉ cần chạm biểu tượng để mở, không cần tải ứng dụng.'], installNow: ['立即加入', 'Thêm ngay'],
  ios: ['iPhone（Safari）', 'iPhone (Safari)'], ios1: ['用 Safari 打開這個網頁。', 'Mở trang này bằng Safari.'], ios2: ['點「分享」。如果沒看到，先點「⋯」再點「分享」。', 'Chạm “Chia sẻ”. Nếu không thấy, chạm “⋯” rồi chọn “Chia sẻ”.'], ios3: ['選「加入主畫面」。看到「打開為網頁 App」時請保持開啟。', 'Chọn “Thêm vào MH chính”. Nếu có mục mở dưới dạng ứng dụng web, hãy để bật.'], ios4: ['點右上角「加入」。', 'Chạm “Thêm” ở góc trên bên phải.'],
  android: ['Android（Chrome）', 'Android (Chrome)'], and1: ['用 Chrome 打開這個網頁。', 'Mở trang này bằng Chrome.'], and2: ['點右上角「⋮」。', 'Chạm “⋮” ở góc trên bên phải.'], and3: ['選「加到主畫面」或「安裝應用程式」，再確認。', 'Chọn “Thêm vào Màn hình chính” hoặc “Cài đặt ứng dụng”, rồi xác nhận.'],
  inapp: ['你正在 LINE、Facebook 或 Instagram 裡面開啟網頁，這裡無法加到主畫面。請先改用 Safari 或 Chrome 打開。', 'Bạn đang mở trang trong LINE, Facebook hoặc Instagram nên không thể thêm vào màn hình chính. Hãy mở bằng Safari hoặc Chrome trước.'], openOut: ['用手機瀏覽器打開', 'Mở bằng trình duyệt'], reLogin: ['第一次從圖示打開時，可能需要重新登入一次。', 'Lần đầu mở từ biểu tượng, có thể bạn cần đăng nhập lại.'], installDemo: ['原型只示範說明，正式版上線後才能安裝。', 'Bản mẫu chỉ minh họa hướng dẫn; chỉ cài được khi bản chính thức hoạt động.'],
  login: ['登入', 'Đăng nhập'], logout: ['登出', 'Đăng xuất'], email: ['電子郵件', 'Email'], password: ['密碼', 'Mật khẩu'], signup: ['建立新店家', 'Tạo tiệm mới'], slug: ['預約網址代稱（英文小寫）', 'Tên trong đường dẫn (chữ thường)'], invite: ['邀請碼', 'Mã mời'], publicLink: ['客人預約頁', 'Trang đặt lịch cho khách'],
  delete: ['刪除', 'Xóa'], deleted: ['已刪除', 'Đã xóa'], delAsk: ['確定要刪除「{x}」嗎？', 'Bạn chắc chắn muốn xóa “{x}”?'],
  del_staff: ['客人之後無法預約這位美甲師，過去的預約紀錄會保留。', 'Khách sẽ không thể đặt thợ này nữa. Lịch sử đặt lịch vẫn được giữ.'], del_service: ['使用這項服務的作品也不會再顯示給客人，過去的預約紀錄會保留。', 'Các mẫu thuộc dịch vụ này cũng không còn hiển thị cho khách. Lịch sử đặt lịch vẫn được giữ.'], del_style: ['這張作品會從客人頁移除，無法復原。', 'Mẫu này sẽ bị gỡ khỏi trang của khách và không thể khôi phục.'],
  delAll: ['全部刪除', 'Xóa tất cả'], hideAllAsk: ['確定要刪除全部 {n} 筆嗎？', 'Bạn chắc chắn muốn xóa cả {n} mục?'], hideTip: ['只會從這份待處理清單移除，不代表已經退款。該退給客人的訂金請先退完再刪。', 'Chỉ xóa khỏi danh sách này, không có nghĩa là đã hoàn tiền. Hãy hoàn cọc cho khách trước khi xóa.'],
  clearBtn: ['清空所有預約', 'Xóa toàn bộ lịch hẹn'], clearAsk: ['確定要清空所有預約嗎？', 'Bạn chắc chắn muốn xóa toàn bộ lịch hẹn?'], clearTip: ['每一天的預約和訂金紀錄都會刪掉，無法復原。美甲師、服務、作品和店家設定會保留。', 'Lịch hẹn và tiền cọc của mọi ngày sẽ bị xóa, không thể khôi phục. Thợ, dịch vụ, mẫu và cài đặt được giữ lại.'],
  forceAsk: ['「{x}」還有未完成的預約', '“{x}” vẫn còn lịch hẹn chưa hoàn thành'], forceTip: ['可以把這些預約全部取消再刪除。已付的訂金會列入待退款，系統不會自動通知客人，請自行聯絡。', 'Bạn có thể hủy tất cả lịch này rồi xóa. Tiền cọc đã trả sẽ vào danh sách cần hoàn. Hệ thống không tự báo cho khách, vui lòng tự liên hệ.'], forceBtn: ['取消預約並刪除', 'Hủy lịch và xóa'],
  e_has_bookings: ['有客人正在服務中，完成後才能刪除。', 'Đang có khách được phục vụ. Vui lòng hoàn thành trước khi xóa.'],
  thisM: ['本月', 'Tháng này'], wholeM: ['看整個月', 'Xem cả tháng'],
  ym: ['{y} 年 {m} 月', 'Tháng {m}/{y}'], prevM: ['上個月', 'Tháng trước'], nextM: ['下個月', 'Tháng sau'],
  expTitle: ['讓所有手機都看到你的設定', 'Cho mọi điện thoại thấy cài đặt của bạn'], expTip: ['目前的修改只存在這台裝置。下載設定檔後傳給 Claude，寫進網站，其他人打開就會看到。檔案包含店家、美甲師、服務和作品，不含客人的預約資料。', 'Các thay đổi hiện chỉ lưu trên thiết bị này. Hãy tải tệp cài đặt và gửi cho Claude để đưa vào trang web. Tệp gồm thông tin tiệm, thợ, dịch vụ và mẫu, không có dữ liệu khách.'], expBtn: ['下載設定檔', 'Tải tệp cài đặt'],
  demoBar: ['示範版：預約不會送到店家，也不會扣款。', 'Bản dùng thử: lịch hẹn không gửi đến tiệm và không trừ tiền.'],
  sample: ['店家、美甲師、價格與預約皆為示範資料。', 'Tiệm, thợ, giá và lịch hẹn đều là dữ liệu mẫu.'],
  e_required: ['請先完成：{x}', 'Vui lòng điền: {x}'], e_slot_taken: ['這個時段剛被預約走了，請選別的時間。', 'Giờ này vừa có người đặt. Vui lòng chọn giờ khác.'], e_not_found: ['找不到這筆預約，請確認代碼和手機號碼。', 'Không tìm thấy lịch hẹn. Hãy kiểm tra mã và số điện thoại.'], e_phone: ['請輸入正確的手機號碼。', 'Vui lòng nhập đúng số điện thoại.'], e_login: ['電子郵件或密碼不正確。', 'Email hoặc mật khẩu không đúng.'], e_rate: ['嘗試次數太多，請稍後再試。', 'Thử quá nhiều lần. Vui lòng thử lại sau.'], e_bad: ['資料格式不正確，請檢查後再試。', 'Dữ liệu không hợp lệ. Vui lòng kiểm tra lại.'], e_state: ['這筆預約的狀態已改變，請重新整理。', 'Trạng thái lịch hẹn đã thay đổi. Vui lòng tải lại.'], e_net: ['連線失敗，請再試一次。', 'Lỗi kết nối. Vui lòng thử lại.'], e_slug: ['這個網址代稱或電子郵件已被使用。', 'Tên đường dẫn hoặc email đã được dùng.'],
};
const WD = [['日', '一', '二', '三', '四', '五', '六'], ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']];
export const makeT = lang => {
  const i = lang === 'vi' ? 1 : 0;
  const t = (k, v = {}) => (D[k]?.[i] ?? k).replace(/\{(\w+)\}/g, (_, n) => v[n]);
  t.wd = n => WD[i][n];
  t.nm = o => (o ? (i && o.name_vi) || o.name : '');
  return t;
};
