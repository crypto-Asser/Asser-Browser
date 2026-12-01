# Admin examples

```bash
export API=http://127.0.0.1:8787
export TOKEN=change-me

curl "$API/api/ui-config"
curl -X PUT "$API/api/ui-config" \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"headline":"Your web, your way.","accent":"#9fe8ff","showAssistant":true}'

curl -X PUT "$API/api/latest" \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"version":"0.2.0","releaseNotes":["New UI"],"mandatory":false,"mac":{"url":"https://updates.example.com/updates/Asser-0.2.0-x64.zip","sha512":""}}'
```

The update feed used by `electron-updater` also needs a valid `latest-mac.yml` and the matching signed `.zip` file under `/updates/`.
