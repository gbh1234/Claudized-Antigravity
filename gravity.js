(() => {
  if (window.top !== window || !/^https?:\/\/(127\.0\.0\.1|localhost)(:|\/)/.test(location.href)) return;
  window.__claudeGravity?.destroy();
  const q=(s,root=document)=>root.querySelector(s);
  function isEn(){
    if(window.__agI18n)return !/^zh/i.test(window.__agI18n.locale||'zh');
    for(const sel of ['[data-testid="new-conversation-button"]','[data-testid="automations-button"]','[data-testid="plugins-button"]','[data-testid="settings-button"]']){
      const txt=q(sel)?.textContent?.trim();
      if(txt)return !/[\u4e00-\u9fff]/.test(txt);
    }
    return !/^zh/i.test(document.documentElement?.lang||navigator.language||'');
  }
  const T=(zh,en)=>isEn()?en:zh;
  const langTag=()=>isEn()?'en':'zh';
  // Read the app's selection whenever Settings is visible. On a fresh
  // render, the native environment picker distinguishes the Code layout.
  const ids={chat:'non-technical',code:'developer'};
  const layoutName=v=>v==='code'?T('软件工程','Software Engineering'):T('知识工作','Knowledge Work');
  let mode='chat',frame=0, switching=false, openingSettings=false, disposed=false, confirmed=null;
  const flashTimers=new Map(), spinTimers=new Map();
  const hasPopup=()=>!!q('[role="dialog"][data-open], [data-base-ui-portal] [role="menu"], [data-base-ui-portal] [role="listbox"], #ag-mode-menu.ag-open');
  const dialog=()=>q('.settings-modal-container[role="dialog"][data-open]');
  const radio=(d,v)=>d?.querySelector('[role="radio"][data-testid="mode-option-'+ids[v]+'"]');
  function selected(d){
    if(!radio(d,'code')||!radio(d,'chat'))return null;
    return Object.keys(ids).find(v=>radio(d,v).getAttribute('aria-checked')==='true')||null;
  }
  function showMessage(text){
    q('.cg-notice')?.remove();
    const n=add(document.body,'cg-notice');n.setAttribute('role','status');n.textContent=text;
    setTimeout(()=>n.remove(),3600);
  }
  async function until(fn,ms=1400){
    const end=performance.now()+ms;
    while(!disposed && performance.now()<end){
      const result=fn();if(result)return result;
      await new Promise(resolve=>setTimeout(resolve,25));
    }
  }
  async function change(v,home){
    if(switching||openingSettings||disposed||dialog()||q('[role="dialog"][data-open]'))return;
    if((v===confirmed && v===mode)||(v===mode && q('.agy-home [data-testid="input-box-bottom-toolbar"]')))return;
    let d, ok=false, wasCollapsed=false, expandedFailed=false;
    switching=true;
    document.documentElement.setAttribute('data-cg-changing',v);
    try {
      let trigger=q('[data-testid="settings-button"]');
      const toggle=leftToggle();
      if((!trigger||trigger.disabled)&&toggle?.getAttribute('aria-expanded')==='false'){
        wasCollapsed=true;
        toggle.click();
        trigger=await until(()=>{const b=q('[data-testid="settings-button"]');return b&&!b.disabled?b:null},1200);
        if(!trigger||disposed){
          expandedFailed=true;
          return;
        }
      }else if(!trigger||trigger.disabled){
        expandedFailed=true;
        return;
      }
      trigger.click();
      d=await until(dialog);
      if(!d||disposed)return;
      const general=q('[data-testid="settings-nav-item-General"]',d);
      if(general&&general.getAttribute('aria-current')!=='page')general.click();
      const item=await until(()=>selected(d)&&radio(d,v));
      if(!item||!d.isConnected||disposed||item.hasAttribute('data-disabled')||item.getAttribute('aria-disabled')==='true')return;
      if(selected(d)!==v)item.click();
      ok=!!await until(()=>selected(d)===v && d.isConnected);
      if(ok){confirmed=v;mode=v}
    } finally {
      if(d?.isConnected && !q('[role="dialog"]',d)){
        const closeBtn=q(':scope > button[data-autofocus][aria-label]',d)||q(':scope > button[aria-label]',d);
        if(closeBtn)closeBtn.click();
        else d.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
        if(!disposed)await until(()=>!d.isConnected,350);
      }
      if(wasCollapsed&&!disposed&&!q('[role="dialog"][data-open]')){
        const t2=leftToggle();
        if(t2?.getAttribute('aria-expanded')==='true'){
          t2.click();
          await until(()=>leftToggle()?.getAttribute('aria-expanded')==='false',400);
        }
      }
      switching=false;document.documentElement.removeAttribute('data-cg-changing');
      if(!disposed){
        render();
        if(expandedFailed)showMessage(T('请展开左侧栏，再切换界面布局','Expand the sidebar to switch layout'));
        else if(!ok)showMessage(T('未确认切换，请在「设置 › 常规 › 界面布局」中查看','Switch not confirmed; check Settings › General › Layout'));
        else q('.agy-home .cg-tabs [aria-pressed="true"]')?.focus({preventScroll:true});
      }
    }
  }
  const icons={
    chat:'M4 4h16v12H9l-5 4Z',code:'m7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16',
    pen:'m4 16 12-12 4 4L8 20H4Zm10-10 4 4',book:'M2 9l10-5 10 5-10 5L2 9Zm4 2v5q6 5 12 0v-5m3-1v7',
    bulb:'M9 17c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9Zm1 4h4',
    check:'m4 12 5 5L20 6',bug:'M6 9h12v6a6 6 0 0 1-12 0Zm3 0V6a3 3 0 1 1 6 0v3M3 7l3 3m12 0 3-3M3 14h3m12 0h3M3 21l4-3m10 0 4 3',
    search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6',branch:'M6 3v18m0-5q12 0 12-10m-3 0a3 3 0 1 0 6 0 3 3 0 1 0-6 0'
  };
  const icon=k=>'<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[k]+'"/></svg>';
  const spark='<svg class="cg-spark" aria-hidden="true" viewBox="0 0 48 48" width="42" height="42">'+Array.from({length:13},(_,i)=>'<path transform="rotate('+[0,25,56,80,110,136,165,192,218,242,272,301,330][i]+' 24 24)" fill="#d97757" d="M22 25 20 '+[3,5,1,4,2,6,2,3,5,1,4,2,5][i]+' l5 -1 1 22Z"/>').join('')+'</svg>';
  const crab='<svg class="cg-crab" viewBox="0 0 22 15" width="62" height="43" shape-rendering="crispEdges" aria-hidden="true"><path fill="#d87856" d="M3 2h16v5h3v3h-3v2h-2v3h-2v-3h-2v3h-2v-3H9v3H7v-3H5v3H3v-5H0V7h3Z"/><path fill="#2a1c18" d="M6 5h1v3H6zm9 0h1v3h-1z"/></svg>';
  // Short labels and editable instructions, grouped locally. No network or model call.
  const presets={
    chat:[['pen','写作'],['book','学习'],['code','编程'],['bulb','头脑风暴']],
    code:[['search','了解项目','梳理目录和运行方式'],['bug','排查错误','定位报错原因'],['branch','审查变更','检查 Git 差异'],['check','补充测试','覆盖关键路径']]
  };
  const catalog={
    pen:[
      ['把一段草稿改得更清楚','保留我的语气和原意，帮我删掉重复内容，理顺段落。给出修改稿，并解释最重要的两处改动。'],
      ['起草一封得体的邮件','帮我写一封简洁的邮件，说明来意和希望对方采取的下一步行动。给我两个邮件主题和一版正文。'],
      ['为论文搭建论证框架','帮我把研究问题拆成核心论点、论据和可能的反驳，标明哪些地方还缺证据。不要编造引用。'],
      ['把长文浓缩成一页摘要','根据我提供的材料写一页摘要，开头给出结论，接着列出关键证据、局限和待确认事项。'],
      ['找到适合我的写作风格','从我的文字样本中找出有辨识度的用词、节奏和叙述方式，选一小段示范如何保留这些特点并提升可读性。'],
      ['给文章写三个不同的开头','围绕同一主题，分别用现场细节、一个问题和一个反常识的发现开篇，说明各自适合什么读者。'],
      ['把会议记录整理成行动清单','从会议记录里提取决定、分歧和下一步，列出负责人和截止时间，没有说清的地方标注待确认。'],
      ['写一份三分钟演讲稿','帮我准备一份适合现场讲述的三分钟演讲稿，用一个具体故事引出观点，并标注停顿位置。'],
      ['让英文表达更自然','帮我润色英文草稿，保持事实和专业术语不变，标出容易产生歧义的表达，并解释替换理由。'],
      ['为项目写一份简明介绍','帮我向第一次接触项目的人介绍它解决的问题、实际用法和限制，给出一句话简介和一段展开说明。']
    ],
    book:[
      ['用生活中的例子讲明白一个概念','用日常例子解释我想学的概念，再给出严谨定义和一个反例，最后用一道小题检查我的理解。'],
      ['像导师一样，逐题考我','根据我的学习材料出题。每次只问一题，等我作答后再点评，按我的薄弱点调整下一题。'],
      ['把复习资料整理成知识地图','把资料中的核心概念按先修关系组织起来，给出一条学习路线，并标出最容易混淆的概念。'],
      ['带我精读一篇论文','带我读懂研究问题、方法、关键图表和局限。把作者的结论与根据证据可以合理推断的内容分开。'],
      ['根据剩余时间制定复习计划','根据考试范围、可用时间和我目前的水平，把复习安排到每天，穿插回忆练习和错题回顾。'],
      ['从一道错题找出知识盲点','请先看我的解题过程，找出第一次偏离正确思路的位置，给一个提示，让我自己再试。'],
      ['比较两个容易混淆的概念','用同一个例子对比这两个概念，解释它们各自的适用条件，并给我两道辨析题。'],
      ['把课堂笔记变成记忆卡片','根据课堂笔记制作可用于自测的问答卡，每张卡只考一个知识点，并附简短解释。'],
      ['陪我练习英语口语','根据我选择的场景和水平进行英语角色扮演。一次只说一轮，在我回答后给出一句更自然的表达。'],
      ['检查我能否把概念讲清楚','请扮演刚入门的学生，让我解释一个概念。针对不清楚的地方追问，再总结我需要复习的内容。']
    ],
    code:[
      ['把一张界面截图做成网页','我想把参考截图做成响应式网页。请先确认技术栈，再拆解布局、字号与间距，给出可运行的实现和预览方法。'],
      ['和我一起把想法做成原型','先和我确认使用者和最关键的一步操作，再设计最小可运行原型。每一步都给出可以验证的结果。'],
      ['逐步讲解一段陌生代码','从输入输出开始，沿实际执行顺序解释这段代码，用一组样例数据展示每一步的变化。'],
      ['写个脚本自动处理重复工作','根据我的日常操作设计一个自动化脚本，先给只预览、不改文件的版本，说明如何检查结果。'],
      ['一起定位一条报错','分析我提供的错误信息，区分直接原因和根本原因，给出最短复现步骤与验证修复的方法。'],
      ['帮我选择技术栈','按项目约束比较两种适合的技术方案，从开发成本、维护和部署三个角度给出明确推荐。'],
      ['给现有函数补上边界测试','先根据函数约定列出正常、边界和异常输入，再写一组独立可运行的测试，并说明每个断言的意义。'],
      ['设计一个简洁的 API','从调用者的需求出发，给出接口、请求与响应示例、错误处理和一个最小调用示例。'],
      ['重构一段难读的代码','保持外部行为不变，找出重复逻辑和模糊命名，分小步展示改法和等价性验证。'],
      ['用一个小项目学编程','根据我的经验设计一个能在一小时内完成的小项目。先带我完成第一步，给提示后让我自己动手。']
    ],
    bulb:[
      ['从日常困扰里找产品点子','从我描述的场景中找出频繁出现的困扰，提出五个小产品创意，并为每个创意设计一次低成本验证。'],
      ['为一个项目起名字','根据项目的用户和气质，按三种风格各给出四个名字，说明含义、读音和可能引起的误解。'],
      ['探索值得研究的论文选题','围绕我的研究方向提出五个范围明确的问题，对比可用数据、验证方法和完成难度。'],
      ['给熟悉的话题找个新角度','从不同人群、时间尺度和反面观点出发，提出六个切入角度，每个附一个可以调查的问题。'],
      ['想出三种完全不同的设计方向','为同一个设计目标提出三种视觉方案，分别描述排版、配色、关键交互和取舍。'],
      ['策划一次让人愿意参与的活动','围绕参与者的兴趣、人数与预算想三种互动形式，为最可行的方案写出活动流程。'],
      ['用反向思考突破瓶颈','先列出哪些做法肯定会让目标失败，再反过来提炼出三项今天就能试的行动。'],
      ['把零散灵感整理成可执行方案','把我提供的想法按主题归类，保留有趣的分歧，筛选出一个优先试验并给出判断成败的标准。'],
      ['给故事设计一个出人意料的结尾','基于我提供的人物动机和情节设计三个结尾，分别说明前面需要埋下的伏笔。'],
      ['为一次展示想一个有趣的开场','根据听众和主题，分别从现场实验、故事和提问三个方向构思开场，说明需要准备的材料。']
    ],
    search:[
      ['画出项目的模块关系图','从目录和入口文件出发，用一张简洁的 Mermaid 图说明主要模块如何协作，附关键文件路径。'],
      ['找到本地启动和测试方法','阅读项目说明、依赖清单与脚本，列出环境要求、启动命令、测试命令和验证成功的标志。'],
      ['跟踪一次请求的完整路径','选择一个典型操作，沿入口、业务逻辑和数据层追踪调用链，指出涉及的函数和文件。'],
      ['为新成员写一份上手指南','设计一条半小时内可完成的代码阅读路线，每个停靠点说明它解决什么问题。'],
      ['梳理关键依赖和用途','根据依赖清单和实际引用列出关键依赖、各自用途以及替换时受影响的模块。'],
      ['找出配置项和默认值来源','梳理配置的加载顺序、可覆盖项和默认值，只列名称和来源，不展示密钥或敏感值。'],
      ['了解数据模型和生命周期','找出主要数据结构，讲清创建、读取、修改和清理发生的位置。'],
      ['查看构建和发布流程','从项目脚本与 CI 配置整理构建产物、检查步骤和发布前依赖，不执行发布。'],
      ['定位适合新增功能的位置','根据我要增加的功能，找出最接近的已有实现和最少需要改动的模块。'],
      ['找出代码库的约定','从三处有代表性的实现总结命名、目录、错误处理和测试约定，注明例外。']
    ],
    bug:[
      ['从错误堆栈追踪根因','根据堆栈找到最早出现异常的项目代码，列出最有可能的原因和逐一排除的方法。'],
      ['把偶发问题缩成最小复现','梳理触发条件、时序和状态，设计一个能稳定复现问题的最小场景。'],
      ['排查本地启动失败','对照项目脚本、依赖版本和当前错误，给出最小的排查步骤及预期输出。'],
      ['分析测试为什么在 CI 失败','比较本地与 CI 的运行条件，从路径、版本、时间和执行顺序寻找差异。'],
      ['检查界面状态为何没有更新','沿事件、状态更新和渲染路径定位断点，说明在哪些位置观察哪些值最有用。'],
      ['找出性能变慢的原因','列出关键路径中可能增加耗时的操作，为每个假设设计可复现的测量方式。'],
      ['定位数据不一致的来源','追踪一条数据从写入、缓存到展示的过程，指出最早发生偏差的位置。'],
      ['检查异步任务的执行顺序','按时间线列出并发任务、共享状态与取消逻辑，判断是否存在竞态并说明如何验证。'],
      ['排查打包后才出现的问题','对比开发和生产模式的资源路径、构建选项与加载时机，按优先级提出排查顺序。'],
      ['判断近期改动是否引入回归','结合问题出现的时间和相关改动，列出证据最充分的回归原因及可验证的测试用例。']
    ],
    branch:[
      ['按严重程度审查当前 Git 变更','检查暂存和未暂存的差异，优先列出会造成行为回归的问题，附文件位置、触发条件和修复建议。'],
      ['检查这次修改遗漏了哪些测试','对照 Git 差异逐条检查新分支、边界值和失败路径是否有对应测试。'],
      ['检查接口是否保持兼容','对比变更前后的函数签名、返回格式和调用方，指出会影响现有用户的变化。'],
      ['为当前变更起草 PR 说明','根据当前差异起草标题、改动动机、影响范围、验证步骤和待确认事项，不提交或发布。'],
      ['检查异常与回滚路径','审查改动中途失败时的资源清理、重试和状态恢复，列出可复现的风险。'],
      ['检查影响性能的改动','找出新增的重复计算、额外请求和内存占用，给出可以量化影响的验证方法。'],
      ['检查界面的键盘操作和可读性','检查当前 UI 变动对焦点顺序、键盘操作、可访问名称和窄屏布局的影响。'],
      ['梳理本次修改的影响范围','从改动的接口出发追踪调用者，整理需要回归检查的页面、服务和配置。'],
      ['看看哪些改动可以拆开提交','按改动意图规划独立提交和每步的验证方法，不实际暂存、提交或变更文件。'],
      ['做一次合并前检查','根据差异和项目约定整理合并前检查清单，分清已验证、未验证和阻塞项。']
    ],
    check:[
      ['为新功能设计最小测试集','基于现有测试框架找出最重要的用户路径，设计少量能覆盖关键行为的测试，说明预期结果。'],
      ['把已知错误变成回归测试','根据错误的复现步骤设计一个修复前会失败、修复后能通过的测试，并解释关键断言。'],
      ['补齐空值和边界条件','找出参数边界、缺失值和空集合的处理分支，按照现有测试风格给出参数化用例。'],
      ['设计接口集成测试','梳理接口依赖，设计正常、超时和错误返回下的集成用例，明确哪些依赖需要隔离。'],
      ['覆盖一次完整的用户操作','选择最重要的一条用户流程，设计端到端测试，列出前置条件、操作、断言和清理步骤。'],
      ['检查容易偶发失败的测试','检查时间、随机数和执行顺序依赖，给出可重复运行的替代写法。'],
      ['补充并发与取消场景','为重复触发、中途取消和乱序返回设计确定性测试，避免用固定等待时间。'],
      ['为重构建立行为基线','从现有实现提取外部可观察行为，设计能够证明重构前后等价的用例。'],
      ['把手工验证清单变成自动化测试','分析我提供的验证清单，区分适合自动化和需要人工判断的部分，给出第一批测试代码。'],
      ['检查断言是否真的能发现问题','审阅现有测试，找出即使实现错误也会通过的断言，逐条给出更有效的替代写法。']
    ]
  };
  function greetingName(raw){
    const text=String(raw||'').replace(/\s+/g,' ').trim();
    const cleaned=text.replace(/^(?:Hi|Hello|Hey)\s+there[，,！!\s]+/i,'Hello, ');
    const lead=/^(?:早上好|上午好|下午好|晚上好|早安|晚安|你好|您好|欢迎回来|嗨|哈喽|欢迎|夜深了|很高兴见到你|很高兴见到您)[，,！!、\s]+((?:(?!\. [A-Za-z]).)+?)(?=[，,。？！!?]|$)|^(?:Good (?:morning|afternoon|evening)|Hello|Hi|Hey|Welcome back|Back at it|How can I help(?: you)?|What(?:’|')s next)[，,！!]+\s*([^，,。？！!?]+?)(?=[。！？!?，,]|\.(?!\s*[A-Za-z])|$)/i;
    const tail=/^([^，,！!？?。]{1,42})[，,！!](?=\s*(?:[\u4e00-\u9fff]|what|how|let|welcome|where|ready|good|shall|it's))/i;
    const m=lead.exec(cleaned);
    const first=m?.[1]||m?.[2]||tail.exec(cleaned)?.[1]||'';
    const name=first.trim();
    if(!/^[\p{L}\p{M}\p{N}][\p{L}\p{M}\p{N} .’'·_-]{0,39}$/u.test(name))return '';
    if(/^(?:今天|我们|准备好|欢迎|你好|您好|早上好|晚上好|下午好|请问|有什么)|^(?:what|how|let['’]s|ready|welcome|good|today|there|everyone|friend|on your mind)\b/i.test(name))return '';
    return name;
  }
  const extraIcons={
    shuffle:'M20 10a8 8 0 0 0-14-4L3 9m0-5v5h5m-4 5a8 8 0 0 0 14 4l3-3m0 5v-5h-5',
    close:'M6 6l12 12M18 6 6 18',enter:'M20 5v9H4m5-5-5 5 5 5'
  };
  Object.assign(icons,extraIcons);
  const pages=new Map();
  const panelOwners=new WeakMap();
  function closePanel(home,restore=false){
    const panel=q('.cg-prompts',home);if(!panel)return;
    const opener=panelOwners.get(panel);
    panel.remove();
    home.removeAttribute('data-cg-open');
    opener?.setAttribute('aria-expanded','false');
    if(restore)opener?.focus({preventScroll:true});
  }
  function makeDraft(task,code){
    const scope=code?'请以当前项目为范围，先只读分析并给出建议，不要修改文件、提交代码或执行有副作用的操作。':'';
    return task+scope+'如果缺少必要信息，请先问我一两个最关键的问题。已有足够信息时直接开始。';
  }
  // Match both catalogues against the current editor, not a stale DOM node or
  // a per-mode variable. A manual edit turns that suggestion into user text.
  const templates=Object.entries(presets).flatMap(([area,groups])=>
    groups.flatMap(([key])=>catalog[key].map(([,task])=>makeDraft(task,area==='code'))));
  function suggestionSpan(text){
    let start=-1,end=-1;
    for(const value of templates){
      const pos=text.lastIndexOf(value);
      if(pos>start){start=pos;end=pos+value.length}
    }
    if(start<0)return null;
    // V3 could leave multiple suggestions joined with blank lines.
    while(start>0){
      const left=text.slice(0,start).trimEnd();
      const prev=templates.find(v=>left.endsWith(v));
      if(!prev)break;
      start=left.length-prev.length;
    }
    return {start,end};
  }
  function draftRange(ed){
    let text='';
    const parts=[];
    function visit(node){
      if(node.nodeType===3){
        if(node.length)parts.push({node,start:text.length,end:text.length+node.length});
        text+=node.data;
      }else if(node.nodeType===1){
        if(node.matches('[contenteditable=false],img,[data-lexical-decorator]')){text+='\uFFFC';return}
        if(node.tagName==='BR'){text+='\n';return}
        if(node!==ed && /^(DIV|P|LI)$/.test(node.tagName) && text)text+='\n';
        for(const child of node.childNodes)visit(child);
      }
    }
    visit(ed);
    const span=suggestionSpan(text),range=document.createRange();
    if(span){
      const first=parts.find(p=>p.end>span.start),last=parts.find(p=>p.end>=span.end);
      range.setStart(first.node,span.start-first.start);
      range.setEnd(last.node,span.end-last.start);
    }else{
      const last=parts.at(-1);
      if(last&&last.end===text.length)range.setStart(last.node,last.node.length);
      else range.selectNodeContents(ed);
      range.collapse(false);
    }
    return {range,prefix:!span&&text.trim()?'\n\n':'',replace:!!span};
  }
  const enCat={pen:'Write',book:'Learn',code:'Code',bulb:'Brainstorm',search:'Explore',bug:'Debug',branch:'Review',check:'Test'};
  const enDetail={search:'Map layout and runtime',bug:'Pinpoint root cause',branch:'Inspect Git changes',check:'Cover critical paths'};
  const catLabel=(k,zh)=>isEn()?(enCat[k]||zh):zh;
  const catDetail=(k,zh)=>isEn()?(enDetail[k]||zh):zh;
  function caretAtEnd(ed,sel){
    if(!sel.rangeCount||!ed.contains(sel.focusNode))return false;
    const r=document.createRange();r.selectNodeContents(ed);
    try{r.setStart(sel.focusNode,sel.focusOffset)}catch{return false}
    return !r.toString().trim();
  }
  let drafting=false;
  async function insertDraft(home,task){
    if(drafting||switching)return;
    const ed=q('.surface-composer [contenteditable="true"]',home);
    if(!ed||ed.getAttribute('aria-disabled')==='true'){showMessage(T('请等输入框就绪后再试','Wait for the composer to be ready'));return}
    const next=makeDraft(task,home.dataset.cgMode==='code');
    drafting=true;
    try {
      ed.focus({preventScroll:true});
      const {range,prefix,replace}=draftRange(ed);
      const selection=window.getSelection(),before=ed.textContent;
      const old=range.toString();
      if(replace && old===next){closePanel(home);return}
      selection.removeAllRanges();selection.addRange(range);
      // Lexical synchronizes the browser selection on selectionchange.
      await new Promise(resolve=>setTimeout(resolve,32));
      if(disposed||!ed.isConnected||!ed.contains(document.activeElement)||before!==ed.textContent||
        !ed.contains(selection.anchorNode)||!ed.contains(selection.focusNode)||
        (replace ? selection.rangeCount===0||selection.getRangeAt(0).toString()!==old||selection.isCollapsed : !selection.isCollapsed||(before.trim()&&!caretAtEnd(ed,selection)))){
        if(!disposed)showMessage(T('输入内容或光标已变化，请重新选择建议','Input or cursor changed; pick a suggestion again'));
        return;
      }
      document.execCommand('insertText',false,prefix+next);
      if(ed.textContent.includes(next)){
        const card=ed.closest('.surface-composer-card');
        if(card){
          const prev=flashTimers.get(card);
          if(prev)clearTimeout(prev);
          card.dataset.cgDraftFlash='1';
          flashTimers.set(card,setTimeout(()=>{
            flashTimers.delete(card);
            if(card.isConnected)card.removeAttribute('data-cg-draft-flash');
          },450));
        }
        closePanel(home);ed.focus({preventScroll:true});ed.scrollTop=ed.scrollHeight;
      }else showMessage(T('未确认草稿写入，请检查输入框','Could not confirm draft insertion; check the input'));
    }finally{drafting=false}
  }
  function openCategory(home,opener,k,t,focusKey){
    closePanel(home);
    const activeMode=home.dataset.cgMode||mode;
    const groups=presets[activeMode]||presets[mode];
    const panel=add(home.firstElementChild,'cg-prompts','section');
    let curKey=k,curLabel=catLabel(k,t),curOpener=opener;
    panelOwners.set(panel,curOpener);home.dataset.cgOpen=curKey;
    panel.setAttribute('aria-label',isEn()?curLabel+' suggestions':curLabel+'建议');
    curOpener?.setAttribute('aria-expanded','true');
    const top=add(panel,'cg-prompt-top');
    const tablist=add(top,'cg-prompt-tabs');
    tablist.setAttribute('role','tablist');
    tablist.setAttribute('aria-label',T('建议分类','Suggestion categories'));
    const chipButtons=[...(q('.cg-chips',home)?.querySelectorAll('button')||[])];
    const findChip=catKey=>{
      const idx=groups.findIndex(([gk])=>gk===catKey);
      return idx>=0?chipButtons[idx]:null;
    };
    const tabButtons=new Map();
    let badge;
    const list=add(panel,'cg-rows');list.setAttribute('aria-live','polite');
    function updateBadge(){
      const idx=pages.get(curKey)??0;
      if(badge)badge.textContent=(idx+1)+'/2';
    }
    function showRows(index){
      pages.set(curKey,index);
      updateBadge();
      list.replaceChildren();
      for(const [label,prompt] of (catalog[curKey]||[]).slice(index*5,index*5+5)){
        const row=button(list,'<span>'+label+'</span>'+icon('enter'),()=>insertDraft(home,prompt));
        row.title=prompt+T('（替换上一条完整建议，保留手写内容，不自动发送）',' (replaces previous full suggestion, keeps your edits, does not send)');
      }
    }
    function switchTab(catKey,catLabel){
      if(catKey===curKey){closePanel(home,true);return}
      curOpener?.setAttribute('aria-expanded','false');
      curKey=catKey;curLabel=catLabel;
      curOpener=findChip(catKey)||opener;
      panelOwners.set(panel,curOpener);
      home.dataset.cgOpen=curKey;
      panel.setAttribute('aria-label',isEn()?curLabel+' suggestions':curLabel+'建议');
      curOpener?.setAttribute('aria-expanded','true');
      for(const [gk,btn] of tabButtons){
        const on=gk===curKey;
        btn.setAttribute('aria-selected',String(on));
        btn.tabIndex=on?0:-1;
      }
      showRows(pages.get(curKey)??0);
      tabButtons.get(curKey)?.focus({preventScroll:true});
    }
    for(const [gk,gl] of groups){
      const lbl=catLabel(gk,gl);
      const tb=button(tablist,icon(gk)+'<span>'+lbl+'</span>',()=>switchTab(gk,lbl));
      tb.dataset.cat=gk;
      tb.setAttribute('role','tab');
      const on=gk===curKey;
      tb.setAttribute('aria-selected',String(on));
      tb.tabIndex=on?0:-1;
      tabButtons.set(gk,tb);
    }
    const more=button(top,icon('shuffle')+'<span>'+T('换一组','Shuffle')+'</span><span class="cg-page-badge" data-ag-no-i18n="">1/2</span>',()=>{
      showRows(((pages.get(curKey)??0)+1)%2);
      more.classList.remove('cg-spinning');
      void more.offsetWidth;
      more.classList.add('cg-spinning');
      const prev=spinTimers.get(more);
      if(prev)clearTimeout(prev);
      spinTimers.set(more,setTimeout(()=>{
        spinTimers.delete(more);
        if(!disposed&&more.isConnected)more.classList.remove('cg-spinning');
      },260));
      more.focus({preventScroll:true});
    });
    more.className='cg-shuffle';
    more.title=T('换一组建议','Show another set');
    badge=q('.cg-page-badge',more);
    const close=button(top,icon('close'),()=>closePanel(home,true));
    close.className='cg-prompt-close';
    close.setAttribute('aria-label',T('关闭建议','Close suggestions'));
    close.title=T('关闭建议 (Esc)','Close suggestions (Esc)');
    showRows(pages.get(curKey)??0);
    if(focusKey&&tabButtons.has(focusKey))tabButtons.get(focusKey).focus({preventScroll:true});
    else if(opener?.matches?.(':focus-visible'))q('button',list)?.focus({preventScroll:true});
    requestAnimationFrame(()=>{if(!panel.isConnected)return;const r=panel.getBoundingClientRect();if(r.bottom>window.innerHeight-8||r.top<46)panel.scrollIntoView({block:'nearest',inline:'nearest'})});
  }
  function outside(e){
    for(const panel of document.querySelectorAll('.cg-prompts')){
      if(panel.contains(e.target))continue;
      const h=panel.closest('.agy-home');
      if(!h)continue;
      if(e.target.closest?.('.surface-composer')){
        const target=panel;
        window.addEventListener('pointerup',()=>{if(!disposed&&target.isConnected&&q('.cg-prompts',h)===target)closePanel(h)},{once:true,capture:true});
      }else closePanel(h);
    }
  }
  function panelKey(e){
    if(e.isComposing||e.keyCode===229)return;
    const panel=e.target.closest?.('.cg-prompts')||q('.cg-prompts');
    if(!panel||hasPopup())return;
    if(e.key==='Escape'){
      if(q('.cg-account-menu')||e.target.closest?.('.cg-browse'))return;
      const h=panel.closest('.agy-home');
      if(!h)return;
      e.preventDefault();e.stopPropagation();closePanel(h,true);return;
    }
    if(!panel.contains(e.target))return;
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      const tabs=[...panel.querySelectorAll('.cg-prompt-tabs [role="tab"]')];
      if(!tabs.length)return;
      const activeIdx=tabs.findIndex(t=>t.getAttribute('aria-selected')==='true');
      const i=tabs.indexOf(e.target);
      const cur=i>=0?i:activeIdx>=0?activeIdx:0;
      const next=e.key==='ArrowRight'?(cur+1)%tabs.length:(cur-1+tabs.length)%tabs.length;
      e.preventDefault();e.stopPropagation();
      tabs[next]?.click();
      tabs[next]?.focus({preventScroll:true});
      return;
    }
    if(!['ArrowUp','ArrowDown','Home','End'].includes(e.key))return;
    const rows=[...panel.querySelectorAll('.cg-rows button')],i=rows.indexOf(e.target);
    e.preventDefault();e.stopPropagation();
    rows[e.key==='Home'?0:e.key==='End'?rows.length-1:e.key==='ArrowDown'?(i+1)%rows.length:(i<=0?rows.length-1:i-1)]?.focus();
  }
  document.addEventListener('pointerdown',outside,true);
  document.addEventListener('keydown',panelKey,true);
  const noI18nRe=/\bcg-(head|tabs|chips|prompts|notice|browse-label|browse-filter|day|empty|usage-title|menu-caption|history-text|history-time|identity|initial|reset|period|projects-empty|menu-email|filter-count|page-badge)\b/;
  function add(root,cls,tag='div'){
    const el=document.createElement(tag);el.className=cls;el.setAttribute('data-cg-owned','');
    if(noI18nRe.test(cls))el.setAttribute('data-ag-no-i18n','');
    root.append(el);return el;
  }
  function button(root,html,fn){
    const b=document.createElement('button');b.type='button';b.innerHTML=html;b.onclick=fn;root.append(b);return b;
  }
  function draw(home){
    const holder=q('.surface-composer',home), title=q('.home-greeting-title',home);
    if(!holder||!title||!home.firstElementChild?.contains(holder))return;
    const name=resolveUserName(sideData().userStatus,title.textContent,!!sideStore);
    const lang=langTag();
    const h=new Date().getHours();
    const greet=h<5?T('夜深了','Still up'):h<12?T('早上好','Good morning'):h<18?T('下午好','Good afternoon'):T('晚上好','Good evening');
    const msg=greet+(name?(isEn()?', ':'，')+name:'');
    const signature=mode+'|'+lang+'|'+(mode==='chat'?msg:'');
    if(home.dataset.cgSig===signature && home.dataset.cgLang===lang && q('.cg-head',home) && q(':scope > .cg-tabs',home))return;
    if(home.dataset.cgMode===mode && home.dataset.cgLang===lang && q('.cg-head',home) && q(':scope > .cg-tabs',home) && q('.cg-prompts',home))return;
    home.querySelectorAll('[data-cg-owned]').forEach(e=>{
      if(!e.classList.contains('cg-tabs') && !e.closest('.cg-tabs'))e.remove();
    });
    home.removeAttribute('data-cg-open');
    const layout=home.firstElementChild;
    let tabs=q(':scope > .cg-tabs',home)||q('.cg-tabs',home);
    if(tabs && tabs.parentElement!==home)home.append(tabs);
    if(!tabs){
      tabs=add(home,'cg-tabs');tabs.setAttribute('role','group');
      const pill=document.createElement('span');
      pill.className='cg-tabs-pill';pill.setAttribute('aria-hidden','true');
      tabs.append(pill);
      for(const [v,lbl] of [['chat',T('对话','Chat')],['code','Code']]){
        const b=button(tabs,icon(v)+lbl,()=>change(v,home));
        b.dataset.mode=v;b.dataset.cgLabel=lbl;
      }
    }
    tabs.dataset.active=mode;
    tabs.setAttribute('aria-label',T('Antigravity 界面布局','Antigravity layout'));
    for(const b of tabs.querySelectorAll('button[data-mode]')){
      const v=b.dataset.mode;
      const lbl=v==='chat'?T('对话','Chat'):'Code';
      if(b.dataset.cgLabel!==lbl){b.innerHTML=icon(v)+lbl;b.dataset.cgLabel=lbl}
      b.setAttribute('aria-pressed',String(mode===v));
      b.title=T('切换至 Antigravity · ','Switch to Antigravity · ')+layoutName(v);
    }
    const head=add(layout,'cg-head');
    const normal=mode==='chat'?msg:'Claude Code';
    const label=document.createElement('span');label.textContent=normal;
    const logo=button(head,mode==='chat'?spark:crab,()=>{
      const alt=logo.getAttribute('aria-pressed')!=='true';
      logo.setAttribute('aria-pressed',String(alt));
      logo.innerHTML=(mode==='chat')!==alt?spark:crab;
      label.textContent=alt?'Welcome back'+(name?', '+name:'')+'!':normal;
    });
    logo.setAttribute('aria-pressed','false');
    logo.title=T('切换欢迎彩蛋','Toggle welcome easter egg');logo.setAttribute('aria-label',logo.title);
    head.append(label);
    const chips=add(layout,'cg-chips');
    for(const [k,t,detail] of presets[mode]){
      const lbl=catLabel(k,t),det=detail?catDetail(k,detail):'';
      const body=det?'<span><b>'+lbl+'</b><small>'+det+'</small></span>':lbl;
      const b=button(chips,icon(k)+body,()=>openCategory(home,b,k,t));
      b.setAttribute('aria-expanded','false');
      b.title=isEn()?'View '+lbl+' suggestions':'查看'+lbl+'建议';
    }
    home.dataset.cgMode=mode;home.dataset.cgLang=lang;home.dataset.cgSig=signature;
  }
  // ClaudeGravity sidebar: use the app's lists, settings, route and search controls.
  const sideIcons={
    folder:'M3 7V5a1 1 0 0 1 1-1h5l2 3h9a1 1 0 0 1 1 1v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Zm0 2h18',
    history:'M4 5v5h5M4 10a8.5 8.5 0 1 1 1.6 7M12 7v5l3 2',
    gauge:'M12 14l4-4M4.93 19.07a10 10 0 1 1 14.14 0',
    down:'m6 9 6 6 6-6', up:'m6 15 6-6 6 6',add:'M5 12h14M12 5v14',
    all:'M3 4h7v7H3zM14 4h7v7h-7zM3 15h7v6H3zM14 15h7v6h-7z',
    settings:'M4 6h3m4 0h9M4 12h9m4 0h3M4 18h3m4 0h9M7 4h4v4H7zM13 10h4v4h-4zM7 16h4v4H7z',
    plus:'M12 5v14M5 12h14',back:'m10 5-7 7 7 7M3 12h18',chevrons:'m7 15 5 5 5-5M7 9l5-5 5 5',
    open:'M5 19 19 5M6 5h13v13',branch:'M6 7v10m0-2c1-6 12 0 12-8M4 5a2 2 0 1 0 4 0 2 2 0 0 0-4 0M4 19a2 2 0 1 0 4 0 2 2 0 0 0-4 0M16 5a2 2 0 1 0 4 0 2 2 0 0 0-4 0'
  };
  Object.assign(icons,sideIcons);
  const nativeButton=id=>q('[data-testid="'+id+'"]');
  function leftToggle(){
    const list=[...document.querySelectorAll('[data-testid="sidebar-toggle"]')];
    if(list.length<=1)return list[0]||null;
    const visible=list.filter(el=>{const r=el.getBoundingClientRect();return r.width>0&&r.height>0});
    const pool=visible.length?visible:list;
    return pool.reduce((best,el)=>el.getBoundingClientRect().left<best.getBoundingClientRect().left?el:best);
  }
  const navState={project:null,timeline:false,expanded:{chat:false,code:true}};
  let sideStore,sideRouter,sideMode,sideLang,sideCompact,sideRoute='',lastUI=0,dirty=true,sideRoot,sideFaults=0,sideTimer=0,lastKnownName='',lastKnownAccount='',hiddenSettings=null,sideResizeObs=null,sideObserved=[];
  function resolveUserName(u,titleText,hasStore){
    if(hasStore){
      const key=u?(u.email||u.id||u.name||'').trim():'';
      if(key!==lastKnownAccount){lastKnownName='';lastKnownAccount=key}
    }
    const raw=u?.name?.trim()||greetingName(titleText||'')||'';
    if(raw)lastKnownName=raw;
    return raw||lastKnownName;
  }
  const escSide=new AbortController();
  function hiddenProjectIds(){
    const out=new Set();
    const ids=window.__agHide?.ids;
    if(ids)for(const id of ids)out.add(id);
    const css=document.getElementById('ag-hide-style')?.textContent||'';
    for(const m of css.matchAll(/\[data-sidebar-section-drop-id="([^"]+)"\]/g))out.add(m[1]);
    return out;
  }
  function sideData(){
    const el=nativeButton('new-conversation-button');
    if(el!==sideRoot || !sideStore || !sideRouter){
      sideRoot=el;sideStore=sideRouter=null;
      const key=el&&Object.keys(el).find(k=>k.startsWith('__reactFiber$'));
      for(let f=key&&el[key];f;f=f.return){
        if(f.memoizedProps?.store?.getState)sideStore=f.memoizedProps.store;
        for(let ctx=f.dependencies?.firstContext;ctx;ctx=ctx.next){
          const v=ctx.memoizedValue;
          if(v?.history && typeof v.navigate==='function' && typeof v.buildLocation==='function')sideRouter=v;
        }
      }
    }
    return sideStore?.getState?.()||{};
  }
  function safeProjects(s){
    const hidden=hiddenProjectIds();
    return (s.sidebarProjects?.projects||[]).filter(p=>p.name&&p.folderUris?.length&&/^[\w-]+$/.test(p.id)&&!hidden.has(p.id));
  }
  function sideBtn(parent,k,text,handler,cls='cg-nav-link'){
    const b=button(parent,icon(k),handler);b.className=cls;
    if(text){const label=document.createElement('span');label.textContent=text;b.append(label)}
    return b;
  }
  function mini(parent,k,title,handler){
    const b=sideBtn(parent,k,'',handler,'cg-mini');b.title=title;b.setAttribute('aria-label',title);return b;
  }
  function railBtn(parent,k,tip,handler){
    const b=sideBtn(parent,k,'',handler,'cg-mini');
    b.dataset.tip=tip;b.setAttribute('aria-label',tip);
    return b;
  }
  function setText(node,str){if(node.textContent!==str)node.textContent=str}
  function hideAccount(){
    q('.cg-account-menu')?.remove();
    document.querySelectorAll('.cg-account[aria-expanded=true],.cg-rail-avatar[aria-expanded=true]').forEach(el=>el.setAttribute('aria-expanded','false'));
  }
  function parseResetMs(raw){
    if(raw==null)return 0;
    if(raw instanceof Date)return Number.isFinite(raw.getTime())?raw.getTime():0;
    if(typeof raw==='number')return Number.isFinite(raw)&&raw>0?(raw<1e12?raw*1000:raw):0;
    if(typeof raw==='string'){
      const t=raw.trim();
      if(/^\d+(\.\d+)?$/.test(t)){const n=Number(t);return Number.isFinite(n)&&n>0?(n<1e12?n*1000:n):0}
      const ms=Date.parse(t);return Number.isFinite(ms)?ms:0;
    }
    if(typeof raw==='object'&&raw.seconds!=null){
      const sec=Number(raw.seconds),ns=Number(raw.nanos||0);
      return Number.isFinite(sec)&&sec>0?sec*1000+(Number.isFinite(ns)?ns/1e6:0):0;
    }
    return 0;
  }
  function formatReset(raw){
    const ms=parseResetMs(raw),diff=ms-Date.now();
    if(!ms||ms>8.64e15||diff<=0)return '';
    const mins=Math.max(1,Math.ceil(diff/60000));
    if(mins<60)return isEn()?'Resets in '+mins+'m':'约 '+mins+' 分钟后重置';
    if(diff<86400000){
      const hrs=Math.round(diff/3600000);
      return isEn()?'Resets in '+hrs+'h':'约 '+hrs+' 小时后重置';
    }
    const d=new Date(ms),now=new Date();
    const day=dt=>Date.UTC(dt.getFullYear(),dt.getMonth(),dt.getDate())/86400000;
    if(day(d)-day(now)===1){
      const hhmm=d.toLocaleTimeString(isEn()?'en-US':'zh-CN',{hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
      return isEn()?'Resets tomorrow '+hhmm:'明天 '+hhmm+' 重置';
    }
    if(isEn())return 'Resets '+(d.getMonth()+1)+'/'+d.getDate();
    return d.toLocaleDateString('zh-CN',{month:'numeric',day:'numeric'})+' 重置';
  }
  function lowestQuota(s){
    const data=Object.values(s.modelQuotaApi?.queries||{}).find(x=>x.data?.isInitialized)?.data;
    let min=Infinity;
    for(const group of data?.groups||[]){
      for(const b of group.buckets||[]){
        if(b.disabled||b.remaining?.case!=='remainingFraction'||!Number.isFinite(b.remaining.value))continue;
        const v=Math.max(0,Math.min(100,b.remaining.value*100));
        if(v<min)min=v;
      }
    }
    if(!Number.isFinite(min))return null;
    const pct=Number(min.toFixed(1));
    return {pct,level:pct<=10?'low':pct<=25?'warn':'ok'};
  }
  function applyQuotaRing(el,quota){
    if(!el)return;
    if(quota){
      el.dataset.cgQuota=quota.level;
      el.style.setProperty('--cg-quota-pct',quota.pct+'%');
    }else{
      delete el.dataset.cgQuota;
      el.style.removeProperty('--cg-quota-pct');
    }
  }
  function openAccount(control){
    if(q('.cg-account-menu')){hideAccount();return}
    const r=control.getBoundingClientRect();
    if(!r.width&&!r.height)return;
    const s=sideData(),menu=add(document.body,'cg-account-menu');
    control.setAttribute('aria-expanded','true');menu.setAttribute('role','menu');menu.setAttribute('aria-label',T('账户与用量','Account & usage'));
    const email=s.userStatus?.email?.trim();
    if(email){
      const emailEl=add(menu,'cg-menu-email');
      emailEl.setAttribute('data-ag-no-i18n','');
      emailEl.textContent=email;
    }
    const data=Object.values(s.modelQuotaApi?.queries||{}).find(x=>x.data?.isInitialized)?.data;
    const groups=(data?.groups||[]).filter(g=>g.buckets?.some(b=>!b.disabled&&b.remaining?.case==='remainingFraction'&&Number.isFinite(b.remaining.value)));
    if(groups.length){
      add(menu,'cg-menu-caption').textContent=T('剩余额度','Remaining quota');
      for(const group of groups){
        const item=add(menu,'cg-usage');
        add(item,'cg-usage-title').textContent=group.displayName;
        for(const b of group.buckets){
          if(b.disabled||b.remaining?.case!=='remainingFraction'||!Number.isFinite(b.remaining.value))continue;
          const v=Math.max(0,Math.min(100,b.remaining.value*100));
          const line=add(item,'cg-meter-line');
          const mhead=add(line,'cg-meter-head');
          add(mhead,'cg-period','span').textContent=({weekly:T('每周','Weekly'),'5h':T('5 小时','5h')})[b.window]||b.displayName;
          add(mhead,'cg-percent','span').textContent=Number(v.toFixed(1))+'%';
          const bar=add(line,'cg-meter'),fill=add(bar,'cg-fill');
          fill.style.width=v+'%';
          fill.dataset.level=v<=10?'low':v<=25?'warn':'ok';
          const resetText=formatReset(b.resetTime)||formatReset(b.resetAt)||formatReset(b.resetsAt);
          if(resetText){
            const rEl=add(line,'cg-reset');
            rEl.setAttribute('data-ag-no-i18n','');
            rEl.textContent=resetText;
          }
        }
      }
    }
    const settings=async page=>{
      if(switching||openingSettings||disposed||dialog()||q('[role="dialog"][data-open]'))return;
      openingSettings=true;
      let wasCollapsed=false;
      try {
        let btn=nativeButton('settings-button');
        const toggle=leftToggle();
        hideAccount();
        if((!btn||btn.disabled)&&toggle?.getAttribute('aria-expanded')==='false'){
          wasCollapsed=true;
          toggle.click();
          btn=await until(()=>{const b=nativeButton('settings-button');return b&&!b.disabled?b:null},1200);
          if(!btn||disposed){
            if(wasCollapsed&&!disposed){
              const t2=leftToggle();
              if(t2?.getAttribute('aria-expanded')==='true')t2.click();
            }
            if(!disposed)showMessage(T('请展开左侧栏后打开设置','Expand the sidebar to open Settings'));
            return;
          }
        }else if(!btn||btn.disabled){
          showMessage(T('请展开左侧栏后打开设置','Expand the sidebar to open Settings'));
          return;
        }
        btn.click();
        const target=await until(()=>dialog()?.querySelector('[data-testid="settings-nav-item-'+page+'"]'));
        if(!disposed)target?.click();
      } finally {
        openingSettings=false;
      }
    };
    sideBtn(menu,'gauge',T('查看用量','View usage'),()=>settings('Usage'));
    sideBtn(menu,'settings',T('设置','Settings'),()=>settings('General'));
    const maxBottom=Math.max(8,innerHeight-menu.offsetHeight-8);
    if(control.classList.contains('cg-rail-avatar')){
      menu.style.left=Math.max(6,Math.min(innerWidth-menu.offsetWidth-8,r.right+10))+'px';
      menu.style.bottom=Math.min(Math.max(10,innerHeight-r.bottom),maxBottom)+'px';
    }else{
      menu.style.left=Math.max(6,Math.min(innerWidth-menu.offsetWidth-8,r.left))+'px';
      menu.style.bottom=Math.min(Math.max(8,innerHeight-r.top+6),maxBottom)+'px';
    }
  }
  function onSideAway(ev){
    if(!ev.target.closest?.('.cg-account-menu,.cg-account,.cg-rail-avatar'))hideAccount();
  }
  function sideKey(ev){
    if(ev.isComposing||ev.keyCode===229||ev.key!=='Escape'||hasPopup())return;
    if(q('.cg-account-menu')){
      ev.preventDefault();ev.stopPropagation();
      hideAccount();
      const trigger=document.body.dataset.cgCompact==='yes'?q('.cg-rail-avatar'):q('.cg-account');
      (trigger||q('.cg-account')||q('.cg-rail-avatar'))?.focus();
      return;
    }
    const browse=q('.cg-browse');
    if(browse){
      if(!ev.target.closest?.('.cg-browse')&&ev.target.closest?.('.surface-composer,[contenteditable="true"],input,textarea,select'))return;
      if(q('.cg-prompts')&&!ev.target.closest?.('.cg-browse'))return;
      const input=q('.cg-filter-input',browse);
      if(ev.target===input&&input.value)return;
      ev.preventDefault();ev.stopPropagation();
      goHome();
      (q('.cg-files [aria-pressed="true"]')||q('.cg-dates'))?.focus();
    }
  }
  document.addEventListener('pointerdown',onSideAway,{capture:true,signal:escSide.signal});
  document.addEventListener('keydown',sideKey,{capture:true,signal:escSide.signal});
  window.addEventListener('resize',hideAccount,{signal:escSide.signal});
  function sideUpdate(){
    dirty=true;
    if(!frame&&!disposed)frame=requestAnimationFrame(render);
  }
  function goHome(){
    navState.project=null;navState.timeline=false;sideUpdate();
  }
  function jump(id,project=false){
    if(!/^[a-zA-Z0-9_-]+$/.test(id))return;
    const a=!project&&q('[data-cascade-id="'+id+'"] a[href]');
    if(a){a.click();goHome();return}
    if(!sideRouter){showMessage(T('请通过原生搜索或项目选择器打开','Open via native search or project picker'));return}
    if(project&&q('.agy-home [contenteditable=true]')?.innerText.trim()){
      showMessage(T('输入框里还有草稿，请先保留草稿再新建'+(mode==='code'?'任务':'对话'),'Keep or clear your draft before starting a new '+(mode==='code'?'task':'chat')));return
    }
    const args=project?{to:'/',search:{project:id}}:{to:'/c/'+id,search:{}};
    Promise.resolve(sideRouter.navigate(args)).catch(()=>showMessage(T('无法打开，请使用原生搜索','Unable to open; use native search')));
    goHome();
  }
  function displayTime(t){
    const d=new Date(t),now=new Date();
    if(d.getFullYear()===now.getFullYear()&&d.getMonth()===now.getMonth()&&d.getDate()===now.getDate()){
      return d.toLocaleTimeString(isEn()?'en-US':'zh-CN',{hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
    }
    if(isEn())return (d.getMonth()+1)+'/'+d.getDate();
    return d.toLocaleDateString('zh-CN',{month:'numeric',day:'numeric'});
  }
  function sideHistory(host,s,project){
    const hidden=hiddenProjectIds();
    const summaries=s.trajectorySummaries?.summaries||{};
    const items=[];
    for(const [id,x] of Object.entries(summaries)){
      if(!x||x.annotations?.archived||x.trajectoryMetadata?.nestingDepth||x.trajectoryMetadata?.parentConversationId)continue;
      if(x.trajectoryMetadata?.projectId&&hidden.has(x.trajectoryMetadata.projectId))continue;
      if(project&&x.trajectoryMetadata?.projectId!==project.id)continue;
      if(!/^[\w-]+$/.test(id))continue;
      const title=(x.annotations?.title||x.summary||'').trim();
      const raw=Number(x.lastModifiedTime?.seconds||x.createdTime?.seconds||0)*1000;
      const time=Number.isFinite(raw)&&raw>0&&raw<=8.64e15?raw:0;
      if(title)items.push({id,title,time});
    }
    items.sort((a,b)=>b.time-a.time);
    const lang=langTag();
    const sig=JSON.stringify([lang,mode,project?.id,project?.name,location.pathname,new Date().toDateString(),[...hidden].sort(),items]);
    if(host._cgKey===sig)return;
    const scope=project?.id||'all';
    const scopeChanged=host._scope!==scope;
    host._cgKey=sig;host._scope=scope;host._cgItems=items;
    let header=q(':scope > .cg-browse-head',host);
    let filterBar=q(':scope > .cg-browse-filter',host);
    let list=q(':scope > .cg-browse-list',host);
    if(!header)header=add(host,'cg-browse-head');
    if(!filterBar){
      filterBar=add(host,'cg-browse-filter');
      const input=document.createElement('input');
      input.className='cg-filter-input';
      input.type='search';
      input.autocomplete='off';
      input.spellcheck=false;
      input.setAttribute('data-ag-no-i18n','');
      const count=document.createElement('span');
      count.className='cg-filter-count';
      count.setAttribute('data-ag-no-i18n','');
      filterBar.append(input,count);
      input.addEventListener('input',()=>{
        host._cgFocusIdx=-1;host._cgFocusId='';
        if(host._cgRenderRows)host._cgRenderRows();
        const l=q(':scope > .cg-browse-list',host);
        if(l)l.scrollTop=0;
      });
      input.addEventListener('blur',()=>{
        host._cgFocusIdx=-1;host._cgFocusId='';
        q(':scope > .cg-browse-list',host)?.querySelectorAll('[data-cg-focus]').forEach(r=>r.removeAttribute('data-cg-focus'));
      });
      input.addEventListener('keydown',ev=>{
        if(ev.isComposing||ev.keyCode===229)return;
        const l=q(':scope > .cg-browse-list',host);
        const rows=l?[...l.querySelectorAll('.cg-history-link')]:[];
        if(ev.key==='ArrowDown'||ev.key==='ArrowUp'){
          if(!rows.length)return;
          ev.preventDefault();ev.stopPropagation();
          rows.forEach(r=>r.removeAttribute('data-cg-focus'));
          let idx=host._cgFocusIdx??-1;
          if(ev.key==='ArrowDown')idx=idx<0?0:(idx+1)%rows.length;
          else idx=idx<=0?rows.length-1:idx-1;
          host._cgFocusIdx=idx;
          const target=rows[idx];
          host._cgFocusId=target.dataset.cgId||'';
          target.setAttribute('data-cg-focus','true');
          target.scrollIntoView({block:'nearest'});
        }else if(ev.key==='Enter'){
          if(!rows.length)return;
          ev.preventDefault();ev.stopPropagation();
          const target=l?.querySelector('.cg-history-link[data-cg-focus="true"]')||rows[0];
          target?.click();
        }else if(ev.key==='Escape'){
          ev.preventDefault();ev.stopPropagation();
          if(input.value){
            input.value='';
            host._cgFocusIdx=-1;host._cgFocusId='';
            if(host._cgRenderRows)host._cgRenderRows();
          }else{
            goHome();
            (q('.cg-files [aria-pressed="true"]')||q('.cg-dates'))?.focus();
          }
        }
      });
    }
    if(!list)list=add(host,'cg-browse-list');
    const input=q('.cg-filter-input',filterBar);
    const count=q('.cg-filter-count',filterBar);
    if(scopeChanged){
      input.value='';
      host._cgFocusIdx=-1;host._cgFocusId='';
    }
    const ph=mode==='code'?T('筛选任务…','Filter tasks…'):T('筛选对话…','Filter chats…');
    if(input.placeholder!==ph)input.placeholder=ph;
    if(input.getAttribute('aria-label')!==ph)input.setAttribute('aria-label',ph);
    const headerKey=JSON.stringify([lang,mode,project?.id,project?.name]);
    if(header._cgKey!==headerKey){
      header._cgKey=headerKey;
      header.replaceChildren();
      mini(header,'back',T('返回原生列表','Back to list'),goHome);
      add(header,'cg-browse-label','span').textContent=project?.name||T('按日期浏览','Browse by date');
      if(project)mini(header,'plus',mode==='code'?T('在此项目中新建任务','New task in project'):T('在此项目中新建对话','New chat in project'),()=>jump(project.id,true));
    }
    const prevScroll=scopeChanged?0:list.scrollTop;
    const prevHostScroll=scopeChanged?0:host.scrollTop;
    host._cgRenderRows=()=>{
      const focusedId=document.activeElement?.closest?.('.cg-browse-list .cg-history-link')?.dataset.cgId||'';
      const allItems=host._cgItems||[];
      const qText=input.value.trim().toLowerCase();
      const filtered=qText?allItems.filter(it=>it.title.toLowerCase().includes(qText)):allItems;
      count.textContent=qText?filtered.length+'/'+allItems.length:String(allItems.length);
      list.replaceChildren();
      if(!filtered.length){
        add(list,'cg-empty').textContent=qText
          ?T('无匹配结果','No matches')
          :(mode==='code'?T('暂无任务','No tasks yet'):T('暂无对话','No chats yet'));
        host._cgFocusIdx=-1;host._cgFocusId='';
        return;
      }
      const day=date=>Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/86400000;
      const today=day(new Date());let previous='';
      for(const {id,title,time} of filtered){
        const age=today-day(new Date(time));
        const category=age<=0?T('今天','Today'):age===1?T('昨天','Yesterday'):age<7?T('过去 7 天','Past 7 days'):age<30?T('过去 30 天','Past 30 days'):T('更早','Earlier');
        if(previous!==category){add(list,'cg-day').textContent=category;previous=category}
        const row=button(list,'',()=>jump(id));row.className='cg-history-link';row.dataset.cgId=id;row.setAttribute('data-project-label','');row.title=title+(time?' · '+displayTime(time):'');
        add(row,'cg-history-text','span').textContent=title;
        if(time>0){const tm=add(row,'cg-history-time','time');tm.dateTime=new Date(time).toISOString();tm.textContent=displayTime(time)}
        if(location.pathname==='/c/'+id)row.setAttribute('aria-current','page');
      }
      const rows=[...list.querySelectorAll('.cg-history-link')];
      let focusIdx=host._cgFocusIdx??-1;
      if(host._cgFocusId){
        const byId=rows.findIndex(r=>r.dataset.cgId===host._cgFocusId);
        if(byId>=0)focusIdx=byId;
        else if(focusIdx>=rows.length)focusIdx=rows.length-1;
      }else if(focusIdx>=rows.length)focusIdx=rows.length-1;
      host._cgFocusIdx=focusIdx;
      if(focusIdx>=0&&document.activeElement===input){
        rows[focusIdx].setAttribute('data-cg-focus','true');
        host._cgFocusId=rows[focusIdx].dataset.cgId||'';
      }
      if(focusedId)list.querySelector('.cg-history-link[data-cg-id="'+focusedId+'"]')?.focus({preventScroll:true});
    };
    host._cgRenderRows();
    list.scrollTop=prevScroll;
    host.scrollTop=prevHostScroll;
  }
  function isSideCompact(side,toggle,split){
    if(toggle.getAttribute('aria-expanded')!=='false')return false;
    const pane=split?[...split.children].find(c=>c.contains(side)):null;
    const sw=pane?.style?.width?.trim()||'';
    if(sw)return /^(?:0(?:px|%|rem|em)?|min\(0(?:px|%)?\b)/i.test(sw);
    const el=pane||side,r=el.getBoundingClientRect(),st=getComputedStyle(el);
    return !(r.width>80&&r.right>40&&st.display!=='none'&&st.visibility!=='hidden');
  }
  function sideRender(){
    const nav=nativeButton('sidebar-navigation-items'),split=nativeButton('sidebar-split');
    const side=nav?.closest('[role=navigation]'),list=nativeButton('conversation-list-sidebar');
    const settings=nativeButton('settings-button'),toggle=leftToggle();
    if(!side||!split||!settings||!toggle||!list)return;
    const pane=[...split.children].find(c=>c.contains(side))||side;
    if(typeof ResizeObserver!=='undefined'&&(sideObserved[0]!==pane||sideObserved[1]!==split)){
      sideResizeObs?.disconnect();
      sideResizeObs=new ResizeObserver(()=>{if(isSideCompact(side,toggle,split)!==sideCompact)sideUpdate()});
      sideResizeObs.observe(pane);
      sideResizeObs.observe(split);
      sideObserved=[pane,split];
    }
    const route=location.pathname+location.search;
    const lang=langTag();
    const compact=isSideCompact(side,toggle,split);
    const navChanged=sideMode!==mode||sideRoute!==route;
    const changed=navChanged||sideLang!==lang;
    if(sideCompact!==undefined&&sideCompact!==compact)hideAccount();
    sideCompact=compact;
    if(navChanged){navState.timeline=false;navState.project=null;hideAccount();sideMode=mode;sideRoute=route}
    if(sideLang!==lang){hideAccount();sideLang=lang}
    const wait=750-(performance.now()-lastUI);
    if(!changed&&!dirty&&wait>0&&q('.cg-tools',nav)&&q('.cg-projects',side)&&q('.cg-account',side)&&!!q('.cg-rail',split)===compact){
      if(!sideTimer)sideTimer=setTimeout(()=>{sideTimer=0;sideUpdate()},wait);
      return;
    }
    if(sideTimer){clearTimeout(sideTimer);sideTimer=0}
    lastUI=performance.now();dirty=false;
    const s=sideData(),u=s.userStatus,pr=safeProjects(s),isCode=mode==='code';
    const quota=lowestQuota(s);
    document.body.dataset.cgSide=mode;document.body.dataset.cgCompact=compact?'yes':'no';
    document.body.dataset.cgLang=lang;
    const oldBrand=q('.cg-brand',nav);oldBrand?.remove();
    let tools=q('.cg-tools',nav);
    const toolsKey=mode+'|'+lang;
    if(!tools||tools.dataset.area!==toolsKey){
      tools?.remove();tools=add(nav,'cg-tools');tools.dataset.area=toolsKey;
      nativeButton('new-conversation-button')?.after(tools);
      sideBtn(tools,'search',isCode?T('搜索任务','Search tasks'):T('搜索','Search'),()=>nativeButton('sidebar-search-button')?.click());
      const history=sideBtn(tools,'history',isCode?T('任务记录','Tasks'):T('对话','Chats'),()=>{
        navState.timeline=!navState.timeline;navState.project=null;sideUpdate()
      });history.classList.add('cg-dates');history.title=T('按日期浏览','Browse by date');
      if(!isCode){
        const folderBar=add(tools,'cg-folder-bar');
        const folders=sideBtn(folderBar,'folder',T('项目','Projects'),()=>{navState.expanded.chat=!navState.expanded.chat;goHome()});
        folders.classList.add('cg-folders');folders.insertAdjacentHTML('beforeend',icon('down'));
      }
    }
    if(!isCode){
      const folderBar=q('.cg-folder-bar',tools),hasAdd=!!nativeButton('sidebar-add-project-button');
      if(folderBar&&hasAdd&&!q('.cg-mini',folderBar))mini(folderBar,'plus',T('创建新项目','New project'),()=>nativeButton('sidebar-add-project-button')?.click());
    }
    q('.cg-dates',tools).setAttribute('aria-pressed',String(navState.timeline));
    const folders=q('.cg-folders',tools);
    if(folders&&folders.getAttribute('aria-expanded')!==String(navState.expanded.chat))folders.setAttribute('aria-expanded',String(navState.expanded.chat));
    if(navState.project&&!pr.some(p=>p.id===navState.project))navState.project=null;
    const expanded=navState.expanded[mode];
    let projects=q('.cg-projects',side);
    const projectKey=JSON.stringify([mode,lang,expanded,navState.project,!!nativeButton('sidebar-add-project-button'),pr.map(p=>[p.id,p.name])]);
    if(!projects||projects._cgKey!==projectKey){
      projects?.remove();projects=add(isCode?nav.parentElement:tools,'cg-projects');projects._cgKey=projectKey;
      if(isCode){
        const head=add(projects,'cg-project-head');
        const fold=button(head,T('项目','Projects')+icon('down'),()=>{navState.expanded[mode]=!expanded;goHome()});fold.setAttribute('aria-expanded',String(expanded));
        if(nativeButton('sidebar-add-project-button'))mini(head,'plus',T('创建新项目','New project'),()=>nativeButton('sidebar-add-project-button')?.click());
      }
      if(expanded){
        const files=add(projects,'cg-files');
        const all=sideBtn(files,'all',T('全部项目','All projects'),goHome);all.setAttribute('aria-pressed',String(!navState.project));
        for(const p of pr){
          const b=sideBtn(files,isCode?'branch':'folder',p.name,()=>{navState.timeline=false;navState.project=navState.project===p.id?null:p.id;sideUpdate()});
          b.setAttribute('data-project-label','');
          q('span',b)?.setAttribute('data-ag-no-i18n','');
          b.title=T('查看项目对话 · ','Filter by project · ')+p.name;b.setAttribute('aria-pressed',String(navState.project===p.id));
        }
        if(pr.length===0){
          const emptyPr=add(files,'cg-projects-empty');
          emptyPr.setAttribute('data-ag-no-i18n','');
          emptyPr.textContent=T('暂无项目','No projects yet');
        }
      }
    }
    const project=pr.find(p=>p.id===navState.project);
    const viewport=list.closest('.overflow-y-auto.flex.flex-col')||list.parentElement;
    let browse=q('.cg-browse',side);
    if(navState.timeline||project){
      if(!browse){
        if(viewport)viewport.scrollTop=0;
        browse=add(viewport,'cg-browse');
      }
      browse.setAttribute('aria-label',T('历史对话','History'));
      if(viewport)viewport.dataset.cgBrowsing='1';
      sideHistory(browse,s,project);
    }else{
      if(browse){
        const prevVp=browse.parentElement;
        if(prevVp)delete prevVp.dataset.cgBrowsing;
        browse.remove();
      }
      if(viewport)delete viewport.dataset.cgBrowsing;
    }
    let foot=q('.cg-account',side);
    if(!foot){
      foot=add(settings.parentElement,'cg-account','button');foot.type='button';
      foot.setAttribute('aria-expanded','false');foot.setAttribute('aria-haspopup','menu');foot.setAttribute('data-project-label','');
      foot.innerHTML='<span class="cg-initial" data-ag-no-i18n=""></span><span class="cg-identity" data-ag-no-i18n=""><b data-ag-no-i18n=""></b><small data-ag-no-i18n=""></small></span>'+icon('chevrons');
      foot.onclick=()=>openAccount(foot);
      if(hiddenSettings?.el!==settings){
        hiddenSettings={el:settings,tabIndex:settings.getAttribute('tabindex'),ariaHidden:settings.getAttribute('aria-hidden')};
        settings.setAttribute('tabindex','-1');settings.setAttribute('aria-hidden','true');
      }
    }
    const name=resolveUserName(u,q('.home-greeting-title')?.textContent||'',!!sideStore)||T('账户','Account');
    const plan=u?.userTier?.name?.trim()||T('设置与用量','Settings & usage');
    const initial=(Array.from(name)[0]||(isEn()?'A':'账')).toUpperCase();
    const footInit=q('.cg-initial',foot);
    setText(footInit,initial);setText(q('b',foot),name);setText(q('small',foot),plan);
    applyQuotaRing(footInit,quota);
    let rail=q('.cg-rail',split);
    const railKey=mode+'|'+lang;
    if(rail&&rail.dataset.area!==railKey){rail.remove();rail=null}
    if(compact&&!rail){
      rail=add(split,'cg-rail');rail.dataset.area=railKey;
      const items=[
        ['plus',isCode?T('新建任务 · Ctrl+N','New task · Ctrl+N'):T('新建对话 · Ctrl+N','New chat · Ctrl+N'),'new-conversation-button'],
        ['search',T('搜索 · Ctrl+K','Search · Ctrl+K'),'sidebar-search-button'],
        ['history',isCode?T('任务记录','Tasks'):T('对话','Chats'),'sidebar-toggle'],
        ['folder',T('展开项目','Projects'),'sidebar-toggle']
      ];
      for(const [k,tip,id] of items){
        const b=railBtn(rail,k,tip,()=>{
          if(k==='history'){navState.timeline=true;navState.project=null;leftToggle()?.click();sideUpdate();return}
          if(k==='folder'){navState.expanded[mode]=true;goHome();leftToggle()?.click();return}
          nativeButton(id)?.click();
        });
        if(k==='plus')b.classList.add('cg-rail-new');
      }
      const avatar=add(rail,'cg-rail-avatar','button');
      avatar.type='button';avatar.setAttribute('aria-expanded','false');avatar.setAttribute('aria-haspopup','menu');
      avatar.setAttribute('aria-label',T('账户与用量','Account & usage'));avatar.setAttribute('data-project-label','');
      const avText=document.createElement('span');avText.setAttribute('data-ag-no-i18n','');avatar.append(avText);
      avatar.onclick=()=>openAccount(avatar);
    }else if(!compact)rail?.remove();
    if(rail){
      const avatar=q('.cg-rail-avatar',rail);
      if(avatar){
        setText(q('span',avatar)||avatar,initial);
        const tip=name+' · '+plan;
        if(avatar.dataset.tip!==tip)avatar.dataset.tip=tip;
        avatar.removeAttribute('title');
        applyQuotaRing(avatar,quota);
      }
    }
    for(const row of side.querySelectorAll('[data-cascade-id]')){
      const item=s.trajectorySummaries?.summaries?.[row.dataset.cascadeId];
      row.toggleAttribute('data-cg-active',!!(item?.notFullyIdle||item?.hasRunningSubagents||item?.backgroundTaskCount>0));
    }
  }
  function clearSide(){
    if(sideTimer){clearTimeout(sideTimer);sideTimer=0}
    if(sideResizeObs){sideResizeObs.disconnect();sideResizeObs=null;sideObserved=[]}
    if(hiddenSettings?.el){
      const {el,tabIndex,ariaHidden}=hiddenSettings;
      if(tabIndex==null)el.removeAttribute('tabindex');else el.setAttribute('tabindex',tabIndex);
      if(ariaHidden==null)el.removeAttribute('aria-hidden');else el.setAttribute('aria-hidden',ariaHidden);
      hiddenSettings=null;
    }
    escSide.abort();hideAccount();
    if(document.body){delete document.body.dataset.cgSide;delete document.body.dataset.cgCompact;delete document.body.dataset.cgLang}
    document.querySelectorAll('[data-cg-active]').forEach(el=>el.removeAttribute('data-cg-active'));
    document.querySelectorAll('[data-cg-browsing]').forEach(el=>delete el.dataset.cgBrowsing);
    document.querySelectorAll('[data-cg-quota]').forEach(el=>{delete el.dataset.cgQuota;el.style.removeProperty('--cg-quota-pct')});
    document.querySelectorAll('.cg-tools,.cg-rail,.cg-browse,.cg-account,.cg-projects').forEach(el=>el.remove());
  }
  function syncSide(){
    if(sideFaults>=3)return;
    try{sideRender();sideFaults=0}catch(err){
      sideFaults++;
      if(sideFaults>=3){clearSide();console.warn('ClaudeGravity sidebar restored',err.message)}
      else console.warn('ClaudeGravity sidebar retry '+sideFaults,err.message);
    }
  }
  function render(){
    frame=0;
    if(document.body)document.body.dataset.cgLang=langTag();
    const actual=selected(dialog());
    if(actual){confirmed=actual;mode=actual}
    else if(!switching){
      const homeBar=q('.agy-home [data-testid="input-box-bottom-toolbar"]');
      const bar=homeBar||(!confirmed?q('[data-testid="input-box-bottom-toolbar"]'):null);
      if(bar){
        mode=q('[data-testid="environment-selector-trigger"]',bar)?'code':'chat';
        if(homeBar)confirmed=null;
      }
    }
    syncSide();
    document.querySelectorAll('.agy-home').forEach(draw);
  }
  const observer=new MutationObserver(mutations=>{
    if(frame)return;
    const relevant=mutations.some(m=>{
      const el=m.target.nodeType===1?m.target:m.target.parentElement;
      return !el?.closest?.('[data-testid="planner-response-text"], .prose');
    });
    if(relevant)frame=requestAnimationFrame(render);
  });
  observer.observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:['aria-checked','data-open','aria-expanded']});render();
  const clock=setInterval(render,60000);
  window.__claudeGravity={destroy(){
    clearInterval(clock);clearSide();
    for(const [card,id] of flashTimers){clearTimeout(id);card.removeAttribute('data-cg-draft-flash')}
    flashTimers.clear();
    for(const [el,id] of spinTimers){clearTimeout(id);el.classList.remove('cg-spinning')}
    spinTimers.clear();
    document.querySelectorAll('[data-cg-draft-flash]').forEach(el=>el.removeAttribute('data-cg-draft-flash'));
    document.removeEventListener('pointerdown',outside,true);
    document.removeEventListener('keydown',panelKey,true);
    document.querySelectorAll('[data-cg-open]').forEach(e=>e.removeAttribute('data-cg-open'));
    disposed=true;document.documentElement.removeAttribute('data-cg-changing');observer.disconnect();cancelAnimationFrame(frame);
    document.querySelectorAll('[data-cg-owned]').forEach(e=>e.remove());
    document.querySelectorAll('[data-cg-mode]').forEach(e=>{delete e.dataset.cgMode;delete e.dataset.cgSig;delete e.dataset.cgLang});
  }};
})();
