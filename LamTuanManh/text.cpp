// CSES 1158 - Book Shop (cai tui 0/1: moi cuon sach mua toi da 1 lan)
#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;

int main() {
    int n,x;    cin >> n >> x;
    vector<int> gia(n);
    vector<int> trang(n);

    for(int i = 0; i < n; i++)  cin >> gia[i];
    for(int i = 0; i < n; i++)  cin >> trang[i];

    vector<int> dp(x,0);
    for(int i = 0 ; i < n; i++){
        int h = gia[i];
        int p = trang[i];
        for(int s = 0; s <= x; s++){
            if(s >= h){
            int komua = dp[s];
            int comua = dp[s-h] + p;
            dp[s] = max(komua, comua);
            }
        }
    }
    cout << dp[x];

}
