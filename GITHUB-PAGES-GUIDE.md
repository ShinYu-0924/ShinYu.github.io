# ShinYu 作品集｜GitHub Pages 上架教學

本網站是靜態網站，可使用 GitHub Pages，不必重新安裝套件或編寫程式。ZIP 包含公開網站、後台編輯器、圖片、CSS、JavaScript 及資料檔。不要直接將 ZIP 上傳成網站。

## 路線 A：無權杖，手動上架

1. 到作品集管理後台，完成文字、圖片及風格設定，按儲存草稿，並預覽。
2. 進入「發佈／下載與備份」，按「下載完整網站 ZIP」。ZIP 是目前瀏覽器已儲存草稿的完整網站。
3. 到 [GitHub 儲存庫](https://github.com/shinyu-0924/ShinYu.github.io)，選用目前 Pages 發佈分支，先用 Code → Download ZIP 留存原版。
4. 到 [Settings → Pages](https://github.com/shinyu-0924/ShinYu.github.io/settings/pages)，確認 Build and deployment 的 Source。如果使用 Deploy from a branch，記下 **Branch** 與 **/(root) 或 /docs**。不要憑猜測選 master 或 main。若使用 GitHub Actions，先檢查現有工作流程的來源與輸出位置，不要直接切換。
5. 在電腦將下載的網站 ZIP 解壓縮，打開解壓後的內層。你應能直接看到 index.html 與 portfolio-assets 資料夾。
6. 回到儲存庫 Code，切換至步驟 4 確認的分支：
   - /(root)：停留在儲存庫根目錄。
   - /docs：先進入 docs 資料夾。
7. 選 Add file → Upload files，將解壓後的**內容**（不是外層資料夾或 ZIP 檔）拖曳到上傳區。請一併帶入 portfolio-assets/ 的完整目錄結構、所有 HTML/CSS/JS、portfolio-data.json、studio-manifest.json、.nojekyll。若 .nojekyll 未出現在檔案選擇器，可使用 GitHub 網頁 Add file → Create new file，建立名為 .nojekyll 的空白檔（須位於同一發佈資料夾）。
8. 確認待上傳清單及分支，填寫提交訊息（例如 Update portfolio website），按 Commit changes。若分支規則要求拉取請求，依 GitHub 指示開 PR 並合併；尚未合併不會更新正式網站。
9. 到 [Actions](https://github.com/shinyu-0924/ShinYu.github.io/actions) 確認對應 Pages 建置及部署完成，再開啟 [正式作品集](https://shinyu-0924.github.io/ShinYu.github.io/)。可用無痕視窗或 Ctrl+F5 檢查新版本。

### 正確目錄結構（根目錄為例）

    index.html
    admin.html
    portfolio.css
    admin.css
    portfolio.js
    admin.js
    portfolio-store.js
    github-publish.js
    site-export.js
    portfolio-data.json
    studio-manifest.json
    .nojekyll
    GITHUB-PAGES-GUIDE.md
    portfolio-assets/
        original-cover.webp
        portrait.webp
        ...其他作品圖片...

若使用 /docs，以上全部放在 docs/ 裡。原有其他檔案可保留，更新同名檔案即可，不必刪掉整個儲存庫。

## 路線 B：後台 GitHub 授權發佈

在 [GitHub 細粒度權杖設定](https://github.com/settings/personal-access-tokens) 確認：

- Resource owner：shinyu-0924
- Repository access：Only select repositories，選 ShinYu.github.io
- Repository permissions：Contents = Read and write；Pages = Read-only；Metadata 為必要讀取權限。
- 權杖未過期，且帳戶擁有該儲存庫的寫入權限。分支保護規則仍然適用。

後台「設定權杖並發佈」→ 輸入權杖 →「檢查權限並套用 Pages 設定」→ 確認實際分支及資料夾 → 勾選確認 →「確認並發佈」。檢查只確認讀取及實際部署來源；寫入權限須由提交結果證實。提交成功後，後台會比對公開網站主要檔案；若尚未同步，請在 Actions 檢查並稍後點「重新檢查公開網站」。不要將權杖貼進履歷、聊天、ZIP 或儲存庫。

## 兩個不同網址

- ChatGPT 作品集是編輯器的既有預覽來源，不會因 GitHub 提交而自動變更。
- GitHub Pages 正式作品集才是此發佈功能的更新目的地。
- GitHub 上架完成後，亦可把正式網址加上 admin.html 使用後台；草稿存在當前瀏覽器與網站網域，換帳戶或換網域請用 JSON 備份匯入。ZIP 含完整已儲存資料，可另作網站備份。
- 公開站沒有管理入口；知道 admin.html 網址的人可以使用自己的本機草稿編輯器，但無有效 GitHub 授權不能向儲存庫提交。不要將不願公開的個資加入網站檔案。

官方說明：
- [GitHub Pages 發佈來源](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
- [GitHub Pages REST API](https://docs.github.com/en/rest/pages/pages)
