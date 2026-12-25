# DSH-projects

DSH-projects 是 DeepSeek Harness（DSH）里的个人助理与项目/任务面板：一句话交代目标，项目助理拆成任务，执行者带着各自上下文完成，交付回到一块看板上。

## 从源码安装

需要 DeepSeek Harness、Node 24 以上和一个模型 API key。

```sh
git clone https://github.com/TimKingNF/DSH-projects
cd DSH-projects/plugin
dsh plugin --profile web add "$(pwd)"
dsh --profile web
```

## 开发

```sh
cd plugin
npm install --ignore-scripts --no-audit --no-fund --legacy-peer-deps
npm test
```

测试以 `npm test` 的实际输出为准。许可证：[MIT](LICENSE)。
